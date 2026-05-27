"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AppLayout } from "@/components/layout/app-layout";
import { ScoreBadge } from "@/components/ui/score-badge";
import { StatusBadge } from "@/components/ui/status-badge";
import Link from "next/link";
import { ArrowLeft, Globe, Mail, Phone, MapPin } from "lucide-react";

interface CompanyDetail {
  id: string;
  name: string;
  legal_form: string | null;
  vat_piva: string | null;
  website: string | null;
  address: string | null;
  region: string | null;
  sub_sector: string | null;
  public_email: string | null;
  phone: string | null;
  social_links: string[];
  source: string;
  status: string;
  score: number | null;
  classification: string | null;
  error_message: string | null;
  created_at: string;
}

export default function CompanyDetailPage() {
  const { id } = useParams();
  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("companies")
        .select("id, name, legal_form, vat_piva, website, address, region, sub_sector, public_email, phone, social_links, source, status, score, classification, error_message, created_at")
        .eq("id", id)
        .single();
      setCompany(data as CompanyDetail | null);
      setLoading(false);
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin h-8 w-8 border-2 border-emerald-400 border-t-transparent rounded-full" />
        </div>
      </AppLayout>
    );
  }

  if (!company) {
    return (
      <AppLayout>
        <div className="text-center py-16 text-gray-500">
          <p>Company not found</p>
          <Link href="/companies" className="text-emerald-400 text-sm mt-2 inline-block">Back to companies</Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6 max-w-3xl">
        <Link href="/companies" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to companies
        </Link>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-white">{company.name}</h1>
              {company.legal_form && <p className="text-gray-400 text-sm mt-1">{company.legal_form}</p>}
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={company.status} />
              <ScoreBadge score={company.score} classification={company.classification} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            {company.website && (
              <a href={company.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-gray-300 hover:text-emerald-400">
                <Globe className="h-4 w-4 text-gray-500" />
                {company.website}
              </a>
            )}
            {company.public_email && (
              <a href={`mailto:${company.public_email}`} className="flex items-center gap-2 text-sm text-gray-300 hover:text-emerald-400">
                <Mail className="h-4 w-4 text-gray-500" />
                {company.public_email}
              </a>
            )}
            {company.phone && (
              <span className="flex items-center gap-2 text-sm text-gray-300">
                <Phone className="h-4 w-4 text-gray-500" />
                {company.phone}
              </span>
            )}
            {company.address && (
              <span className="flex items-center gap-2 text-sm text-gray-300">
                <MapPin className="h-4 w-4 text-gray-500" />
                {company.address}
              </span>
            )}
          </div>

          {company.vat_piva && (
            <p className="text-xs text-gray-500 mt-4">VAT/P.IVA: {company.vat_piva}</p>
          )}

          {company.error_message && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="text-sm text-red-400">{company.error_message}</p>
            </div>
          )}
        </div>

        {company.status === "scored" && (
          <Link
            href={`/reports/${company.id}`}
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-medium text-white transition-colors"
          >
            View Full Report
          </Link>
        )}
      </div>
    </AppLayout>
  );
}
