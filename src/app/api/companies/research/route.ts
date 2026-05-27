import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { processJob } from "@/lib/engine/pipeline";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { proposition_id, depth = "quick" } = body;

  if (!proposition_id) {
    return NextResponse.json({ error: "proposition_id required" }, { status: 400 });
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

  const { data: pendingCount } = await supabase
    .from("companies")
    .select("id", { count: "exact", head: true })
    .eq("tenant_id", members.tenant_id)
    .eq("proposition_id", proposition_id)
    .eq("status", "pending");

  const { data: job, error } = await supabase
    .from("jobs")
    .insert({
      tenant_id: members.tenant_id,
      proposition_id,
      type: "research",
      status: "queued",
      total_items: 0,
      metadata: { depth },
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Fire-and-forget: process in background
  processJob(job.id, members.tenant_id).catch(console.error);

  return NextResponse.json({
    job_id: job.id,
    pending_companies: pendingCount,
    status: "queued",
  }, { status: 202 });
}
