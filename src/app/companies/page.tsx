"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { AppLayout } from "@/components/layout/app-layout";
import { ScoreBadge } from "@/components/ui/score-badge";
import { StatusBadge } from "@/components/ui/status-badge";
import Link from "next/link";
import {
  Upload, Search, Play, Building2, ExternalLink, Filter,
} from "lucide-react";

interface CompanyRow {
  id: string;
  name: string;
  website: string | null;
  region: string | null;
  sub_sector: string | null;
  status: string;
  score: number | null;
  classification: string | null;
  source: string;
  created_at: string;
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [propositions, setPropositions] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedProp, setSelectedProp] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [researching, setResearching] = useState(false);
  const [discoverTerm, setDiscoverTerm] = useState("");
  const [discoverLocation, setDiscoverLocation] = useState("");
  const [showDiscover, setShowDiscover] = useState(false);

  const loadCompanies = useCallback(async () => {
    const supabase = createClient();
    let query = supabase
      .from("companies")
      .select("id, name, website, region, sub_sector, status, score, classification, source, created_at")
      .order("score", { ascending: false, nullsFirst: false });

    if (selectedProp) query = query.eq("proposition_id", selectedProp);
    if (filterStatus !== "all") query = query.eq("status", filterStatus);

    const { data } = await query.limit(200);
    setCompanies(data || []);
    setLoading(false);
  }, [selectedProp, filterStatus]);

  useEffect(() => {
    async function init() {
      const supabase = createClient();
      const { data } = await supabase
        .from("selling_propositions")
        .select("id, name")
        .order("created_at", { ascending: false });
      setPropositions(data || []);
      if (data && data.length > 0) setSelectedProp(data[0].id);
    }
    init();
  }, []);

  useEffect(() => {
    if (selectedProp) loadCompanies();
  }, [selectedProp, filterStatus, loadCompanies]);

  async function handleCSVImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedProp) return;
    setImporting(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("proposition_id", selectedProp);

    await fetch("/api/companies/import", { method: "POST", body: formData });
    await loadCompanies();
    setImporting(false);
    e.target.value = "";
  }

  async function handleDiscover() {
    if (!discoverTerm || !selectedProp) return;
    setDiscovering(true);

    await fetch("/api/companies/discover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        search_term: discoverTerm,
        location: discoverLocation || undefined,
        proposition_id: selectedProp,
      }),
    });

    await loadCompanies();
    setDiscovering(false);
    setShowDiscover(false);
  }

  async function handleResearch() {
    if (!selectedProp) return;
    setResearching(true);

    await fetch("/api/companies/research", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proposition_id: selectedProp }),
    });

    setResearching(false);
    const interval = setInterval(async () => {
      await loadCompanies();
      const pending = companies.filter((c) => c.status === "pending" || c.status === "researching");
      if (pending.length === 0) clearInterval(interval);
    }, 5000);
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Companies</h1>
            <p className="text-gray-400 mt-1">{companies.length} companies loaded</p>
          </div>
          <div className="flex gap-3">
            <label className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm font-medium text-white cursor-pointer transition-colors">
              <Upload className="h-4 w-4" />
              {importing ? "Importing..." : "Import CSV"}
              <input type="file" accept=".csv" onChange={handleCSVImport} className="hidden" />
            </label>
            <button
              onClick={() => setShowDiscover(!showDiscover)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600/20 text-blue-400 border border-blue-600/30 rounded-lg text-sm font-medium hover:bg-blue-600/30 transition-colors"
            >
              <Search className="h-4 w-4" />
              Discover
            </button>
            <button
              onClick={handleResearch}
              disabled={researching || companies.filter((c) => c.status === "pending").length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 disabled:text-gray-400 rounded-lg text-sm font-medium text-white transition-colors"
            >
              <Play className="h-4 w-4" />
              {researching ? "Running..." : "Research All"}
            </button>
          </div>
        </div>

        {showDiscover && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="text-sm font-medium text-gray-300 mb-4">Google Places Discovery</h3>
            <div className="flex gap-3">
              <input
                value={discoverTerm}
                onChange={(e) => setDiscoverTerm(e.target.value)}
                placeholder="Search term (e.g. installatore fotovoltaico)"
                className="flex-1 px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
              />
              <input
                value={discoverLocation}
                onChange={(e) => setDiscoverLocation(e.target.value)}
                placeholder="Location (e.g. Milano)"
                className="w-48 px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
              />
              <button
                onClick={handleDiscover}
                disabled={discovering || !discoverTerm}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 rounded-lg text-sm font-medium text-white transition-colors"
              >
                {discovering ? "Discovering..." : "Search"}
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-4">
          <select
            value={selectedProp}
            onChange={(e) => setSelectedProp(e.target.value)}
            className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
          >
            {propositions.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-500" />
            {["all", "pending", "researching", "scored", "error"].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filterStatus === s
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "text-gray-400 hover:text-white hover:bg-gray-800"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin h-8 w-8 border-2 border-emerald-400 border-t-transparent rounded-full" />
          </div>
        ) : companies.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No companies yet</p>
            <p className="text-sm mt-1">Import a CSV or use Google Places discovery</p>
          </div>
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase">Company</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase">Region</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase">Score</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase">Source</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase" />
                </tr>
              </thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <Link href={`/companies/${c.id}`} className="text-white hover:text-emerald-400 font-medium text-sm">
                          {c.name}
                        </Link>
                        {c.website && (
                          <a href={c.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-gray-500 mt-0.5 hover:text-gray-300">
                            {c.website.replace(/^https?:\/\//, "").slice(0, 30)}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-400">{c.region || "—"}</td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3"><ScoreBadge score={c.score} classification={c.classification} /></td>
                    <td className="px-4 py-3 text-xs text-gray-500">{c.source.replace("_", " ")}</td>
                    <td className="px-4 py-3">
                      {c.status === "scored" && (
                        <Link href={`/reports/${c.id}`} className="text-xs text-emerald-400 hover:text-emerald-300">
                          View Report
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
