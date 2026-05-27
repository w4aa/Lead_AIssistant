import { z } from "zod";

export const JobSchema = z.object({
  id: z.string().uuid().optional(),
  tenant_id: z.string().uuid().optional(),
  proposition_id: z.string().uuid(),
  type: z.enum(["research", "discovery", "import"]),
  status: z.enum(["queued", "running", "completed", "failed"]),
  total_items: z.number().int().min(0),
  completed_items: z.number().int().min(0).default(0),
  failed_items: z.number().int().min(0).default(0),
  error: z.string().nullable().default(null),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export type Job = z.infer<typeof JobSchema>;
