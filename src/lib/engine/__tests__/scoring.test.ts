import { scoreCompany } from "../scoring";
import type { SellingProposition } from "@/lib/schemas/selling-proposition";
import type { ResearchResult } from "../research";

const mockProposition: SellingProposition = {
  name: "Test",
  offering: "Marketing packages",
  icp: "SME installers",
  discovery_terms: ["test"],
  target_segments: [],
  buying_signals: [
    { description: "Outdated website", weight: "high" },
    { description: "Weak social presence", weight: "medium" },
    { description: "Generic positioning", weight: "low" },
  ],
  disqualifiers: [],
  scoring_rubric: {
    high_weight: 30,
    medium_weight: 20,
    low_weight: 10,
    threshold_qualified: 60,
    threshold_hot: 80,
  },
  research_questions: ["test?"],
  report_template_id: "default",
  catalog: [],
};

describe("scoreCompany", () => {
  it("returns zero score for no signals", () => {
    const research: ResearchResult = {
      pages_fetched: [],
      research_answers: {},
      signals_found: [],
      contact_info: { social_links: [] },
    };

    const result = scoreCompany(research, mockProposition);
    expect(result.total_score).toBe(0);
    expect(result.classification).toBe("low_fit");
    expect(result.signals).toHaveLength(0);
  });

  it("scores high-weight signal with full confidence", () => {
    const research: ResearchResult = {
      pages_fetched: [],
      research_answers: {},
      signals_found: [
        {
          signal: "Outdated website design",
          evidence: "The website uses a 2010-era template",
          source_url: "https://example.com",
          confidence: "high",
        },
      ],
      contact_info: { social_links: [] },
    };

    const result = scoreCompany(research, mockProposition);
    expect(result.total_score).toBe(30);
    expect(result.signals).toHaveLength(1);
    expect(result.signals[0].score_contribution).toBe(30);
  });

  it("reduces score contribution for low confidence", () => {
    const research: ResearchResult = {
      pages_fetched: [],
      research_answers: {},
      signals_found: [
        {
          signal: "Outdated website possibly",
          evidence: "Unclear from limited data",
          source_url: "https://example.com",
          confidence: "low",
        },
      ],
      contact_info: { social_links: [] },
    };

    const result = scoreCompany(research, mockProposition);
    expect(result.total_score).toBeLessThan(30);
    expect(result.signals[0].score_contribution).toBe(12); // 30 * 0.4
  });

  it("classifies as hot when score exceeds threshold", () => {
    const research: ResearchResult = {
      pages_fetched: [],
      research_answers: {},
      signals_found: [
        { signal: "Outdated website", evidence: "Old design", source_url: "https://a.com", confidence: "high" },
        { signal: "Weak social media", evidence: "No posts", source_url: "https://b.com", confidence: "high" },
        { signal: "Generic positioning", evidence: "No differentiator", source_url: "https://c.com", confidence: "high" },
        { signal: "Very outdated website", evidence: "Flash-era tech", source_url: "https://d.com", confidence: "high" },
      ],
      contact_info: { social_links: [] },
    };

    const result = scoreCompany(research, mockProposition);
    expect(result.total_score).toBeGreaterThanOrEqual(80);
    expect(result.classification).toBe("hot");
  });

  it("caps score at 100", () => {
    const signals = Array(10).fill(null).map((_, i) => ({
      signal: `Outdated website ${i}`,
      evidence: `Evidence ${i}`,
      source_url: `https://example.com/${i}`,
      confidence: "high" as const,
    }));

    const research: ResearchResult = {
      pages_fetched: [],
      research_answers: {},
      signals_found: signals,
      contact_info: { social_links: [] },
    };

    const result = scoreCompany(research, mockProposition);
    expect(result.total_score).toBeLessThanOrEqual(100);
  });
});
