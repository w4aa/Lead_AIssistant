import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import Papa from "papaparse";

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const propositionId = searchParams.get("proposition_id");
  const minScore = searchParams.get("min_score");
  const classification = searchParams.get("classification");

  let query = supabase
    .from("companies")
    .select("*")
    .eq("status", "scored")
    .order("score", { ascending: false });

  if (propositionId) query = query.eq("proposition_id", propositionId);
  if (minScore) query = query.gte("score", parseFloat(minScore));
  if (classification) query = query.eq("classification", classification);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const rows = (data || []).map((c) => ({
    name: c.name,
    website: c.website || "",
    address: c.address || "",
    region: c.region || "",
    sub_sector: c.sub_sector || "",
    public_email: c.public_email || "",
    phone: c.phone || "",
    score: c.score || 0,
    classification: c.classification || "",
    social_links: (c.social_links || []).join("; "),
    marketing_diagnosis: c.report?.marketing_diagnosis?.diagnosis || "",
    tailored_angle: c.report?.marketing_diagnosis?.tailored_angle || "",
    suggested_packages: c.report?.action_kit?.suggested_packages?.join(", ") || "",
    draft_outreach: c.report?.action_kit?.draft_outreach || "",
  }));

  const csv = Papa.unparse(rows);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="leads-export-${new Date().toISOString().split("T")[0]}.csv"`,
    },
  });
}
