"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AppLayout } from "@/components/layout/app-layout";
import { ScoreBadge } from "@/components/ui/score-badge";
import type { CompanyReport } from "@/lib/schemas/company";
import {
  ArrowLeft, Globe, Mail, Phone, ExternalLink,
  TrendingUp, Target, FileText, Link2,
} from "lucide-react";
import Link from "next/link";

interface CompanyWithReport {
  id: string;
  name: string;
  website: string | null;
  score: number;
  classification: string;
  report: CompanyReport;
}

export default function ReportDetailPage() {
  const { id } = useParams();
  const [company, setCompany] = useState<CompanyWithReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("companies")
        .select("id, name, website, score, classification, report")
        .eq("id", id)
        .single();
      setCompany(data as CompanyWithReport | null);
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

  if (!company || !company.report) {
    return (
      <AppLayout>
        <div className="text-center py-16 text-gray-500">
          <p>Report not found</p>
          <Link href="/reports" className="text-emerald-400 text-sm mt-2 inline-block">Back to reports</Link>
        </div>
      </AppLayout>
    );
  }

  const r = company.report;

  return (
    <AppLayout>
      <div className="space-y-8 max-w-4xl">
        <Link href="/reports" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to reports
        </Link>

        {/* Snapshot */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">{r.snapshot.name}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-400">
                {r.snapshot.legal_form && <span>{r.snapshot.legal_form}</span>}
                {r.snapshot.location && <span>{r.snapshot.location}</span>}
                {r.snapshot.sub_sector && (
                  <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded-full text-xs">{r.snapshot.sub_sector}</span>
                )}
              </div>
              {r.snapshot.classification_evidence && (
                <p className="text-xs text-gray-500 mt-2">
                  Classification: {r.snapshot.classification_evidence.claim}{" "}
                  <a href={r.snapshot.classification_evidence.source_url} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">[source]</a>
                </p>
              )}
            </div>
            <ScoreBadge score={company.score} classification={company.classification} />
          </div>
        </div>

        {/* Signals */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-emerald-400" />
            Signals & Score Breakdown
          </h2>
          <div className="mb-4">
            <div className="flex items-center gap-4">
              <div className="flex-1 bg-gray-800 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    company.classification === "hot" ? "bg-red-500"
                    : company.classification === "qualified" ? "bg-emerald-500"
                    : "bg-yellow-500"
                  }`}
                  style={{ width: `${company.score}%` }}
                />
              </div>
              <span className="text-xl font-bold text-white">{company.score}</span>
            </div>
          </div>
          <div className="space-y-3">
            {r.signals.map((signal, i) => (
              <div key={i} className="border border-gray-800 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white text-sm">{signal.signal}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        signal.weight === "high" ? "bg-red-500/20 text-red-400"
                        : signal.weight === "medium" ? "bg-yellow-500/20 text-yellow-400"
                        : "bg-gray-500/20 text-gray-400"
                      }`}>
                        {signal.weight}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        signal.confidence === "high" ? "bg-emerald-500/20 text-emerald-400"
                        : signal.confidence === "medium" ? "bg-blue-500/20 text-blue-400"
                        : "bg-gray-500/20 text-gray-400"
                      }`}>
                        {signal.confidence} conf.
                      </span>
                    </div>
                    <p className="text-sm text-gray-400 mt-1">{signal.evidence}</p>
                    <a href={signal.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline mt-1">
                      <Link2 className="h-3 w-3" />
                      {signal.source_url.replace(/^https?:\/\//, "").slice(0, 50)}
                    </a>
                  </div>
                  <span className="text-sm font-mono text-emerald-400 ml-4">+{signal.score_contribution}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Marketing Diagnosis */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
            <Target className="h-5 w-5 text-blue-400" />
            Marketing Diagnosis
          </h2>
          <p className="text-gray-300">{r.marketing_diagnosis.diagnosis}</p>
          <div className="mt-4 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-lg">
            <p className="text-sm font-medium text-emerald-400 mb-1">Tailored Angle</p>
            <p className="text-gray-300 text-sm">{r.marketing_diagnosis.tailored_angle}</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {r.marketing_diagnosis.evidence_sources.map((url, i) => (
              <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300">
                <ExternalLink className="h-3 w-3" />
                Source {i + 1}
              </a>
            ))}
          </div>
        </div>

        {/* Action Kit */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
            <FileText className="h-5 w-5 text-yellow-400" />
            Action Kit
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {r.action_kit.website && (
              <a href={r.action_kit.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-gray-300 hover:text-white">
                <Globe className="h-4 w-4 text-gray-500" />
                {r.action_kit.website.replace(/^https?:\/\//, "")}
              </a>
            )}
            {r.action_kit.public_email && (
              <a href={`mailto:${r.action_kit.public_email}`} className="flex items-center gap-2 text-sm text-gray-300 hover:text-white">
                <Mail className="h-4 w-4 text-gray-500" />
                {r.action_kit.public_email}
              </a>
            )}
            {r.action_kit.phone && (
              <span className="flex items-center gap-2 text-sm text-gray-300">
                <Phone className="h-4 w-4 text-gray-500" />
                {r.action_kit.phone}
              </span>
            )}
          </div>

          {r.action_kit.suggested_packages && r.action_kit.suggested_packages.length > 0 && (
            <div className="mb-6">
              <p className="text-sm font-medium text-gray-400 mb-2">Suggested Packages</p>
              <div className="flex flex-wrap gap-2">
                {r.action_kit.suggested_packages.map((pkg, i) => (
                  <span key={i} className="px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-medium">
                    {pkg}
                  </span>
                ))}
              </div>
            </div>
          )}

          {r.action_kit.draft_outreach && (
            <div>
              <p className="text-sm font-medium text-gray-400 mb-2">Draft Outreach</p>
              <div className="p-4 bg-gray-800 rounded-lg">
                <p className="text-sm text-gray-300 whitespace-pre-wrap">{r.action_kit.draft_outreach}</p>
              </div>
            </div>
          )}
        </div>

        {/* Sources Appendix */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
            <Link2 className="h-5 w-5 text-gray-400" />
            Sources Appendix
          </h2>
          <div className="space-y-2">
            {r.sources_appendix.map((source, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-gray-800/50 last:border-0">
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-sm text-gray-300 hover:text-emerald-400 flex items-center gap-2">
                  <ExternalLink className="h-3 w-3" />
                  {source.title || source.url.replace(/^https?:\/\//, "").slice(0, 60)}
                </a>
                <span className="text-xs text-gray-500">{new Date(source.fetched_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
