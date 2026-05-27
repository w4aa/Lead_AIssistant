import type { SellingProposition, ScoringRubric } from "@/lib/schemas/selling-proposition";
import type { CompanySignal, ScoreBreakdown } from "@/lib/schemas/company";
import type { ResearchResult } from "./research";

export function scoreCompany(
  research: ResearchResult,
  proposition: SellingProposition
): ScoreBreakdown {
  const rubric: ScoringRubric = proposition.scoring_rubric;
  const signals: CompanySignal[] = [];

  for (const found of research.signals_found) {
    const matchedBuyingSignal = proposition.buying_signals.find((bs) => {
      const keywords = bs.description.toLowerCase().split(/\s+/);
      const evidence = found.signal.toLowerCase() + " " + found.evidence.toLowerCase();
      return keywords.filter((k) => k.length > 3).some((k) => evidence.includes(k));
    });

    const weight = matchedBuyingSignal?.weight || "low";
    const weightValue = weight === "high"
      ? rubric.high_weight
      : weight === "medium"
        ? rubric.medium_weight
        : rubric.low_weight;

    const confidenceMultiplier =
      found.confidence === "high" ? 1.0
      : found.confidence === "medium" ? 0.7
      : 0.4;

    const contribution = Math.round(weightValue * confidenceMultiplier);

    signals.push({
      signal: found.signal,
      evidence: found.evidence,
      source_url: found.source_url,
      confidence: found.confidence,
      weight,
      score_contribution: contribution,
    });
  }

  const rawScore = signals.reduce((sum, s) => sum + s.score_contribution, 0);
  const total_score = Math.min(100, Math.max(0, rawScore));

  const classification =
    total_score >= rubric.threshold_hot ? "hot" as const
    : total_score >= rubric.threshold_qualified ? "qualified" as const
    : "low_fit" as const;

  return { total_score, signals, classification };
}
