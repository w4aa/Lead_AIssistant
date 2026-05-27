import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SellingPropositionSchema } from "@/lib/schemas/selling-proposition";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("selling_propositions")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = SellingPropositionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { data: members } = await supabase
    .from("tenant_members")
    .select("tenant_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  if (!members) {
    return NextResponse.json({ error: "No tenant found" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("selling_propositions")
    .insert({
      tenant_id: members.tenant_id,
      name: parsed.data.name,
      offering: parsed.data.offering,
      icp: parsed.data.icp,
      discovery_terms: parsed.data.discovery_terms,
      target_segments: parsed.data.target_segments,
      buying_signals: parsed.data.buying_signals,
      disqualifiers: parsed.data.disqualifiers,
      scoring_rubric: parsed.data.scoring_rubric,
      research_questions: parsed.data.research_questions,
      report_template_id: parsed.data.report_template_id,
      catalog: parsed.data.catalog,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
