import { z } from "zod";

export const SignalSchema = z.object({
  description: z.string(),
  weight: z.enum(["high", "medium", "low"]),
});

export const PackageSchema = z.object({
  name: z.string(),
  description: z.string(),
  price_hint: z.string().optional(),
});

export const ScoringRubricSchema = z.object({
  high_weight: z.number().min(0).max(100).default(30),
  medium_weight: z.number().min(0).max(100).default(20),
  low_weight: z.number().min(0).max(100).default(10),
  threshold_qualified: z.number().min(0).max(100).default(60),
  threshold_hot: z.number().min(0).max(100).default(80),
});

export const SellingPropositionSchema = z.object({
  id: z.string().uuid().optional(),
  tenant_id: z.string().uuid().optional(),
  name: z.string().min(1),
  offering: z.string().min(1),
  icp: z.string().min(1),
  discovery_terms: z.array(z.string()).min(1),
  target_segments: z.array(z.string()).default([]),
  buying_signals: z.array(SignalSchema).min(1),
  disqualifiers: z.array(z.string()).default([]),
  scoring_rubric: ScoringRubricSchema.default({
    high_weight: 30,
    medium_weight: 20,
    low_weight: 10,
    threshold_qualified: 60,
    threshold_hot: 80,
  }),
  research_questions: z.array(z.string()).min(1),
  report_template_id: z.string().default("default"),
  catalog: z.array(PackageSchema).default([]),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export type Signal = z.infer<typeof SignalSchema>;
export type Package = z.infer<typeof PackageSchema>;
export type ScoringRubric = z.infer<typeof ScoringRubricSchema>;
export type SellingProposition = z.infer<typeof SellingPropositionSchema>;

export const GREEN_ENERGY_PRESET: Omit<SellingProposition, "id" | "tenant_id" | "created_at" | "updated_at"> = {
  name: "Marketing → Green Energy (Italy)",
  offering: "Marketing & brand-awareness packages specialized for renewable-energy companies",
  icp: "Italian renewable-energy installers and traders; established enough to have budget, lacking a strong in-house marketing function (SME sweet spot)",
  discovery_terms: [
    "installatore fotovoltaico {provincia}",
    "impianti fotovoltaici aziende",
    "energie rinnovabili {citta}",
    "comunità energetica rinnovabile",
    "impianti solari",
  ],
  target_segments: [
    "43.21.02 - Renewable-system installers",
    "43.21.01 - PV/lighting installers",
    "35.14.01 - Renewable electricity traders",
    "35.12.00 - Renewable producers",
    "35.21.10 - Biomethane",
  ],
  buying_signals: [
    { description: "Outdated/thin website in a booming market", weight: "high" },
    { description: "Weak or dormant social presence (consumer-facing)", weight: "medium" },
    { description: "Hiring commercial/sales roles (growth)", weight: "medium" },
    { description: "Recently founded and expanding", weight: "medium" },
    { description: "Generic, undifferentiated positioning", weight: "low" },
  ],
  disqualifiers: [
    "Large utilities (have in-house agencies)",
    "Single-plant SPV / holding producers (no brand need)",
    "Micro-firms with no budget signals",
    "Recently revamped brand",
  ],
  scoring_rubric: {
    high_weight: 30,
    medium_weight: 20,
    low_weight: 10,
    threshold_qualified: 60,
    threshold_hot: 80,
  },
  research_questions: [
    "Where in the chain are they (installer/producer/trader)?",
    "Who is their end customer (B2C/B2B/agricultural/industrial)?",
    "How strong is their current brand/web/social presence?",
    "What signals suggest growth or marketing need?",
    "What specific marketing angle would resonate?",
  ],
  report_template_id: "default",
  catalog: [
    { name: "Brand Refresh", description: "Complete brand identity overhaul including logo, visual identity, and brand guidelines" },
    { name: "Local SEO", description: "Google Business Profile optimization, local citations, and geo-targeted content" },
    { name: "Lead-Gen Landing Pages", description: "High-converting landing pages with forms, CTAs, and A/B testing" },
    { name: "Social Management", description: "Monthly social media content calendar, posting, and community management" },
  ],
};
