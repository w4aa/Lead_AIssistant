import { callLLMJSON, type ChatMessage } from "@/lib/gateway/llm";
import type { SellingProposition } from "@/lib/schemas/selling-proposition";

const FIRECRAWL_URL = process.env.FIRECRAWL_API_URL || "https://api.firecrawl.dev/v1";
const FIRECRAWL_KEY = process.env.FIRECRAWL_API_KEY || "";

export interface FetchedPage {
  url: string;
  title: string;
  content: string;
  fetched_at: string;
  status_code: number;
}

export interface ResearchResult {
  pages_fetched: FetchedPage[];
  research_answers: Record<string, { answer: string; sources: string[] }>;
  signals_found: Array<{
    signal: string;
    evidence: string;
    source_url: string;
    confidence: "high" | "medium" | "low";
  }>;
  contact_info: {
    website?: string;
    contact_page?: string;
    public_email?: string;
    phone?: string;
    social_links: string[];
  };
}

export async function fetchPage(url: string): Promise<FetchedPage> {
  const fetched_at = new Date().toISOString();

  if (FIRECRAWL_KEY) {
    const res = await fetch(`${FIRECRAWL_URL}/scrape`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${FIRECRAWL_KEY}`,
      },
      body: JSON.stringify({
        url,
        formats: ["markdown"],
      }),
    });

    if (!res.ok) {
      return { url, title: "", content: "", fetched_at, status_code: res.status };
    }

    const data = await res.json();
    return {
      url,
      title: data.data?.metadata?.title || "",
      content: data.data?.markdown || "",
      fetched_at,
      status_code: 200,
    };
  }

  const res = await fetch(url, {
    headers: { "User-Agent": "LeadAIssistant/1.0 (research bot)" },
    signal: AbortSignal.timeout(15000),
  });

  const html = await res.text();
  const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const textContent = (bodyMatch?.[1] || html)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 8000);

  return {
    url,
    title: titleMatch?.[1]?.trim() || "",
    content: textContent,
    fetched_at,
    status_code: res.status,
  };
}

export async function researchCompany(
  companyName: string,
  companyWebsite: string | undefined,
  proposition: SellingProposition,
  depth: "quick" | "deep" = "quick"
): Promise<ResearchResult> {
  const pages: FetchedPage[] = [];

  if (companyWebsite) {
    try {
      const mainPage = await fetchPage(companyWebsite);
      pages.push(mainPage);

      if (depth === "deep") {
        const subPages = ["/about", "/chi-siamo", "/servizi", "/services", "/contatti", "/contact"];
        for (const path of subPages) {
          try {
            const base = companyWebsite.replace(/\/$/, "");
            const page = await fetchPage(`${base}${path}`);
            if (page.status_code === 200 && page.content.length > 100) {
              pages.push(page);
            }
          } catch { /* skip unreachable sub-pages */ }
        }
      }
    } catch { /* website unreachable — that's itself a signal */ }
  }

  const model = depth === "deep"
    ? (process.env.DEEP_LLM_MODEL || "gpt-4o")
    : (process.env.DEFAULT_LLM_MODEL || "gpt-4o-mini");

  const pagesContext = pages
    .map((p) => `### ${p.title || p.url}\nURL: ${p.url}\n${p.content.slice(0, 3000)}`)
    .join("\n\n---\n\n");

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: `You are a B2B company research analyst. You analyze public web pages to answer research questions about a company.

CRITICAL RULES:
- Every claim MUST include the source URL it came from
- Only use information from the provided web pages
- If information is not available, say so — never fabricate
- NO personal data — only company-level information
- Output valid JSON matching the specified schema`,
    },
    {
      role: "user",
      content: `Research company: "${companyName}"

## Seller's Context
Offering: ${proposition.offering}
Ideal Customer: ${proposition.icp}

## Research Questions
${proposition.research_questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}

## Buying Signals to Look For
${proposition.buying_signals.map((s) => `- ${s.description} (weight: ${s.weight})`).join("\n")}

## Disqualifiers
${proposition.disqualifiers.map((d) => `- ${d}`).join("\n")}

## Web Pages Fetched
${pagesContext || "No pages could be fetched — the website may be down or nonexistent."}

Return JSON with this structure:
{
  "research_answers": { "<question>": { "answer": "<answer>", "sources": ["<url>"] } },
  "signals_found": [{ "signal": "<description>", "evidence": "<quote/paraphrase from page>", "source_url": "<url>", "confidence": "high|medium|low" }],
  "contact_info": { "website": "<url>", "contact_page": "<url>", "public_email": "<info@...>", "phone": "<number>", "social_links": ["<urls>"] },
  "disqualified": false,
  "disqualifier_reason": null
}`,
    },
  ];

  const llmResult = await callLLMJSON<{
    research_answers: Record<string, { answer: string; sources: string[] }>;
    signals_found: Array<{
      signal: string;
      evidence: string;
      source_url: string;
      confidence: "high" | "medium" | "low";
    }>;
    contact_info: {
      website?: string;
      contact_page?: string;
      public_email?: string;
      phone?: string;
      social_links?: string[];
    };
  }>({ model, messages });

  return {
    pages_fetched: pages,
    research_answers: llmResult.research_answers || {},
    signals_found: llmResult.signals_found || [],
    contact_info: {
      website: llmResult.contact_info?.website || companyWebsite,
      contact_page: llmResult.contact_info?.contact_page,
      public_email: llmResult.contact_info?.public_email,
      phone: llmResult.contact_info?.phone,
      social_links: llmResult.contact_info?.social_links || [],
    },
  };
}
