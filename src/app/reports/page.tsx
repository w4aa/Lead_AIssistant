"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AppLayout } from "@/components/layout/app-layout";
import { ScoreBadge } from "@/components/ui/score-badge";
import Link from "next/link";
import { FileText } from "lucide-react";

interface ScoredCompany {
  id: string;
  name: string;
  score: number;
  classification: string;
  sub_sector: string | null;
  region: string | null;
}

export default function ReportsPage() {
  const [companies, setCompanies] = useState<ScoredCompany[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("companies")
        .select("id, name, score, classification, sub_sector, region")
        .eq("status", "scored")
        .order("score", { ascending: false })
        .limit(100);
      setCompanies(data || []);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports</h1>
          <p className="text-gray-400 mt-1">{companies.length} scored company dossiers</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin h-8 w-8 border-2 border-emerald-400 border-t-transparent rounded-full" />
          </div>
        ) : companies.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No reports yet</p>
            <p className="text-sm mt-1">Research companies to generate dossiers</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {companies.map((c) => (
              <Link
                key={c.id}
                href={`/reports/${c.id}`}
                className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-white group-hover:text-emerald-400 transition-colors">{c.name}</h3>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                      {c.sub_sector && <span>{c.sub_sector}</span>}
                      {c.region && <span>{c.region}</span>}
                    </div>
                  </div>
                  <ScoreBadge score={c.score} classification={c.classification} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
