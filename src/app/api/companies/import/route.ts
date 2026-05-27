import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import Papa from "papaparse";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const propositionId = formData.get("proposition_id") as string | null;

  if (!file || !propositionId) {
    return NextResponse.json({ error: "file and proposition_id required" }, { status: 400 });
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

  const csvText = await file.text();
  const { data: rows, errors } = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  if (errors.length > 0) {
    return NextResponse.json({ error: "CSV parse errors", details: errors }, { status: 400 });
  }

  const companies = rows.map((row) => ({
    tenant_id: members.tenant_id,
    proposition_id: propositionId,
    name: row.name || row.company_name || row.nome || row.ragione_sociale || "",
    vat_piva: row.vat || row.piva || row.p_iva || row.vat_number || undefined,
    website: row.website || row.sito || row.url || undefined,
    address: row.address || row.indirizzo || undefined,
    region: row.region || row.regione || row.provincia || undefined,
    sub_sector: row.sector || row.settore || row.ateco || undefined,
    public_email: row.email || row.pec || undefined,
    phone: row.phone || row.telefono || undefined,
    source: "csv_import" as const,
    status: "pending" as const,
  })).filter((c) => c.name.trim().length > 0);

  if (companies.length === 0) {
    return NextResponse.json({ error: "No valid companies found in CSV" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("companies")
    .insert(companies)
    .select("id, name");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    imported: data?.length || 0,
    companies: data,
  }, { status: 201 });
}
