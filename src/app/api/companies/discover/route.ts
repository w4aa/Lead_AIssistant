import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { discoverCompanies } from "@/lib/engine/discovery";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { search_term, location, proposition_id, max_results = 20 } = body;

  if (!search_term || !proposition_id) {
    return NextResponse.json({ error: "search_term and proposition_id required" }, { status: 400 });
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

  try {
    const discovered = await discoverCompanies(search_term, location, max_results);

    const companies = discovered.map((d) => ({
      tenant_id: members.tenant_id,
      proposition_id,
      name: d.name,
      address: d.address,
      website: d.website,
      phone: d.phone,
      google_place_id: d.google_place_id,
      region: d.region,
      source: "google_places" as const,
      status: "pending" as const,
    }));

    const { data, error } = await supabase
      .from("companies")
      .upsert(companies, { onConflict: "google_place_id", ignoreDuplicates: true })
      .select("id, name");

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({
      discovered: discovered.length,
      imported: data?.length || 0,
      companies: data,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Discovery failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
