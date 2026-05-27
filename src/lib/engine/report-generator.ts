import { callLLMJSON, type ChatMessage } from "@/lib/gateway/llm";
import type { SellingProposition } from "@/lib/schemas/selling-proposition";
import type { CompanyReport, ScoreBreakdown } from "@/lib/schemas/company";
import type { ResearchResult } from "./research";

export async function generateReport(
  companyName: string,
  research: ResearchResult,
  scoreBreakdown: ScoreBreakdown,
  proposition: SellingProposition
): Promise<CompanyReport> {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content: `You generate structured company dossier reports for B2B sales prospecting.

RULES:
- Every factual claim MUST include its source URL
- Only use information from the provided research data
- Company-level data ONLY — no named individuals
- Output valid JSON matching the exact schema provided`,
    },
    {
      role: "user",
      content: `Generate a report for "${companyName}".

## Seller's Offering
${proposition.offering}

## Research Data
${JSON.stringify(research.research_answers, null, 2)}

## Signals & Score
${JSON.stringify(scoreBreakdown, null, 2)}

## Contact Info Found
${JSON.stringify(research.contact_info, null, 2)}

## Available Packages
${proposition.catalog.map((p) => `- ${p.name}: ${p.description}`).join("\n")}

## Pages Fetched
${research.pages_fetched.map((p) => `- ${p.url} (${p.title})`).join("\n")}

Return JSON matching this schema:
{
  "snapshot": {
    "name": "<company name>",
    "legal_form": "<if found>",
    "website": "<url>",
    "location": "<address/region>",
    "sub_sector": "<classification>",
    "classification_evidence": { "claim": "<why this sector>", "source_url": "<url>", "confidence": "high|medium|low", "fetched_at": "<iso date>" }
  },
  "marketing_diagnosis": {
    "diagnosis": "<2-3 sentence assessment of their marketing state>",
    "tailored_angle": "<specific hook for outreach, tied to evidence>",
    "evidence_sources": ["<urls>"]
  },
  "action_kit": {
    "website": "<url>",
    "contact_page": "<url if found>",
    "public_email": "<info@ if found>",
    "phone": "<if found>",
    "social_links": ["<urls>"],
    "suggested_packages": ["<package names from catalog>"],
    "draft_outreach": "<2-3 sentence opener referencing specific findings>"
  }
}`,
    },
  ];

  const llmResult = await callLLMJSON<{
    snapshot: CompanyReport["snapshot"];
    marketing_diagnosis: CompanyReport["marketing_diagnosis"];
    action_kit: CompanyReport["action_kit"];
  }>({
    model: process.env.DEFAULT_LLM_MODEL || "gpt-4o-mini",
    messages,
  });

  return {
    snapshot: llmResult.snapshot,
    signals: scoreBreakdown.signals,
    score_breakdown: scoreBreakdown,
    marketing_diagnosis: llmResult.marketing_diagnosis,
    action_kit: llmResult.action_kit,
    sources_appendix: research.pages_fetched.map((p) => ({
      url: p.url,
      title: p.title || undefined,
      fetched_at: p.fetched_at,
    })),
  };
}
