import { createServerSupabaseClient } from "@/lib/supabase/server";
import { researchCompany } from "./research";
import { scoreCompany } from "./scoring";
import { generateReport } from "./report-generator";
import type { SellingProposition } from "@/lib/schemas/selling-proposition";

export async function processCompany(
  companyId: string,
  tenantId: string,
  proposition: SellingProposition,
  depth: "quick" | "deep" = "quick"
) {
  const supabase = await createServerSupabaseClient();

  await supabase
    .from("companies")
    .update({ status: "researching" })
    .eq("id", companyId)
    .eq("tenant_id", tenantId);

  try {
    const { data: company } = await supabase
      .from("companies")
      .select("*")
      .eq("id", companyId)
      .eq("tenant_id", tenantId)
      .single();

    if (!company) throw new Error("Company not found");

    const research = await researchCompany(
      company.name,
      company.website || undefined,
      proposition,
      depth
    );

    for (const page of research.pages_fetched) {
      await supabase.from("research_sources").insert({
        tenant_id: tenantId,
        company_id: companyId,
        url: page.url,
        title: page.title,
        content_snippet: page.content.slice(0, 500),
        fetched_at: page.fetched_at,
        status_code: page.status_code,
      });
    }

    const scoreBreakdown = scoreCompany(research, proposition);
    const report = await generateReport(company.name, research, scoreBreakdown, proposition);

    await supabase
      .from("companies")
      .update({
        status: "scored",
        score: scoreBreakdown.total_score,
        classification: scoreBreakdown.classification,
        report,
        raw_research: research,
        public_email: research.contact_info.public_email || company.public_email,
        phone: research.contact_info.phone || company.phone,
        social_links: research.contact_info.social_links || company.social_links,
        sub_sector: report.snapshot.sub_sector || company.sub_sector,
      })
      .eq("id", companyId)
      .eq("tenant_id", tenantId);

    return { success: true, score: scoreBreakdown.total_score };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    await supabase
      .from("companies")
      .update({ status: "error", error_message: message })
      .eq("id", companyId)
      .eq("tenant_id", tenantId);

    return { success: false, error: message };
  }
}

export async function processJob(jobId: string, tenantId: string) {
  const supabase = await createServerSupabaseClient();

  const { data: job } = await supabase
    .from("jobs")
    .select("*, selling_propositions(*)")
    .eq("id", jobId)
    .eq("tenant_id", tenantId)
    .single();

  if (!job) throw new Error("Job not found");

  await supabase
    .from("jobs")
    .update({ status: "running" })
    .eq("id", jobId);

  const proposition = job.selling_propositions as unknown as SellingProposition;

  const { data: companies } = await supabase
    .from("companies")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("proposition_id", job.proposition_id)
    .eq("status", "pending");

  if (!companies || companies.length === 0) {
    await supabase
      .from("jobs")
      .update({ status: "completed", total_items: 0 })
      .eq("id", jobId);
    return;
  }

  await supabase
    .from("jobs")
    .update({ total_items: companies.length })
    .eq("id", jobId);

  let completed = 0;
  let failed = 0;

  for (const company of companies) {
    const result = await processCompany(company.id, tenantId, proposition);
    if (result.success) {
      completed++;
    } else {
      failed++;
    }

    await supabase
      .from("jobs")
      .update({ completed_items: completed, failed_items: failed })
      .eq("id", jobId);
  }

  await supabase
    .from("jobs")
    .update({
      status: failed === companies.length ? "failed" : "completed",
      completed_items: completed,
      failed_items: failed,
    })
    .eq("id", jobId);
}
