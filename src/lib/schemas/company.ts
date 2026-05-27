import { z } from "zod";

export const SourcedClaimSchema = z.object({
  claim: z.string(),
  source_url: z.string().url(),
  confidence: z.enum(["high", "medium", "low"]),
  fetched_at: z.string(),
});

export const CompanySignalSchema = z.object({
  signal: z.string(),
  evidence: z.string(),
  source_url: z.string().url(),
  confidence: z.enum(["high", "medium", "low"]),
  weight: z.enum(["high", "medium", "low"]),
  score_contribution: z.number(),
});

export const ScoreBreakdownSchema = z.object({
  total_score: z.number().min(0).max(100),
  signals: z.array(CompanySignalSchema),
  classification: z.enum(["hot", "qualified", "low_fit", "disqualified"]),
});

export const CompanyReportSchema = z.object({
  snapshot: z.object({
    name: z.string(),
    legal_form: z.string().optional(),
    website: z.string().optional(),
    location: z.string().optional(),
    sub_sector: z.string().optional(),
    classification_evidence: SourcedClaimSchema.optional(),
  }),
  signals: z.array(CompanySignalSchema),
  score_breakdown: ScoreBreakdownSchema,
  marketing_diagnosis: z.object({
    diagnosis: z.string(),
    tailored_angle: z.string(),
    evidence_sources: z.array(z.string().url()),
  }),
  action_kit: z.object({
    website: z.string().optional(),
    contact_page: z.string().optional(),
    public_email: z.string().optional(),
    phone: z.string().optional(),
    social_links: z.array(z.string()).default([]),
    suggested_packages: z.array(z.string()).default([]),
    draft_outreach: z.string().optional(),
  }),
  sources_appendix: z.array(z.object({
    url: z.string().url(),
    title: z.string().optional(),
    fetched_at: z.string(),
  })),
});

export const CompanySchema = z.object({
  id: z.string().uuid().optional(),
  tenant_id: z.string().uuid().optional(),
  proposition_id: z.string().uuid().optional(),
  name: z.string().min(1),
  legal_form: z.string().optional(),
  vat_piva: z.string().optional(),
  website: z.string().optional(),
  address: z.string().optional(),
  region: z.string().optional(),
  sub_sector: z.string().optional(),
  public_email: z.string().optional(),
  phone: z.string().optional(),
  social_links: z.array(z.string()).default([]),
  source: z.enum(["csv_import", "google_places", "manual"]).default("manual"),
  status: z.enum(["pending", "researching", "scored", "error"]).default("pending"),
  score: z.number().min(0).max(100).nullable().default(null),
  classification: z.enum(["hot", "qualified", "low_fit", "disqualified"]).nullable().default(null),
  report: CompanyReportSchema.nullable().default(null),
  raw_research: z.any().nullable().default(null),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export type SourcedClaim = z.infer<typeof SourcedClaimSchema>;
export type CompanySignal = z.infer<typeof CompanySignalSchema>;
export type ScoreBreakdown = z.infer<typeof ScoreBreakdownSchema>;
export type CompanyReport = z.infer<typeof CompanyReportSchema>;
export type Company = z.infer<typeof CompanySchema>;
