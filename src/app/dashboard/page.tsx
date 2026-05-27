"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AppLayout } from "@/components/layout/app-layout";
import { StatusBadge } from "@/components/ui/status-badge";
import Link from "next/link";
import { Building2, Settings, Zap, TrendingUp, AlertCircle } from "lucide-react";

interface Stats {
  totalCompanies: number;
  scoredCompanies: number;
  hotLeads: number;
  qualifiedLeads: number;
  activeJobs: number;
  propositions: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    totalCompanies: 0, scoredCompanies: 0, hotLeads: 0,
    qualifiedLeads: 0, activeJobs: 0, propositions: 0,
  });
  const [recentJobs, setRecentJobs] = useState<Array<Record<string, unknown>>>([]);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: membership } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", user.id)
        .limit(1)
        .single();

      if (!membership) {
        const { data: tenant } = await supabase
          .from("tenants")
          .insert({ name: "My Workspace", owner_id: user.id })
          .select()
          .single();

        if (tenant) {
          await supabase
            .from("tenant_members")
            .insert({ tenant_id: tenant.id, user_id: user.id, role: "owner" });
        }
        setNeedsSetup(true);
        setLoading(false);
        return;
      }

      const [companies, scored, hot, qualified, jobs, props] = await Promise.all([
        supabase.from("companies").select("id", { count: "exact", head: true }),
        supabase.from("companies").select("id", { count: "exact", head: true }).eq("status", "scored"),
        supabase.from("companies").select("id", { count: "exact", head: true }).eq("classification", "hot"),
        supabase.from("companies").select("id", { count: "exact", head: true }).eq("classification", "qualified"),
        supabase.from("jobs").select("*").in("status", ["queued", "running"]).order("created_at", { ascending: false }).limit(5),
        supabase.from("selling_propositions").select("id", { count: "exact", head: true }),
      ]);

      setStats({
        totalCompanies: companies.count || 0,
        scoredCompanies: scored.count || 0,
        hotLeads: hot.count || 0,
        qualifiedLeads: qualified.count || 0,
        activeJobs: jobs.data?.length || 0,
        propositions: props.count || 0,
      });
      setRecentJobs(jobs.data || []);

      if ((props.count || 0) === 0) setNeedsSetup(true);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin h-8 w-8 border-2 border-emerald-400 border-t-transparent rounded-full" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-gray-400 mt-1">Your AI prospecting overview</p>
        </div>

        {needsSetup && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <AlertCircle className="h-5 w-5 text-emerald-400 mt-0.5" />
              <div>
                <h3 className="font-semibold text-emerald-400">Get Started</h3>
                <p className="text-gray-300 text-sm mt-1">
                  Configure your first Selling Proposition to start prospecting.
                </p>
                <Link
                  href="/config-studio"
                  className="inline-flex items-center gap-2 mt-3 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium text-white transition-colors"
                >
                  <Settings className="h-4 w-4" />
                  Open Config Studio
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Companies", value: stats.totalCompanies, icon: Building2, color: "text-blue-400" },
            { label: "Hot Leads", value: stats.hotLeads, icon: Zap, color: "text-red-400" },
            { label: "Qualified", value: stats.qualifiedLeads, icon: TrendingUp, color: "text-emerald-400" },
            { label: "Scored", value: stats.scoredCompanies, icon: Building2, color: "text-yellow-400" },
          ].map((stat) => (
            <div key={stat.label} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">{stat.label}</span>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <p className="text-2xl font-bold text-white mt-2">{stat.value}</p>
            </div>
          ))}
        </div>

        {recentJobs.length > 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Active Jobs</h2>
            <div className="space-y-3">
              {recentJobs.map((job) => (
                <div key={job.id as string} className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-3">
                    <StatusBadge status={job.status as string} />
                    <span className="text-sm text-gray-300">{job.type as string}</span>
                  </div>
                  <span className="text-sm text-gray-400">
                    {job.completed_items as number}/{job.total_items as number} items
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            href="/companies"
            className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-gray-700 transition-colors group"
          >
            <Building2 className="h-8 w-8 text-blue-400 mb-3" />
            <h3 className="font-semibold text-white group-hover:text-emerald-400 transition-colors">Companies</h3>
            <p className="text-sm text-gray-400 mt-1">View, import, and research companies</p>
          </Link>
          <Link
            href="/reports"
            className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-gray-700 transition-colors group"
          >
            <Zap className="h-8 w-8 text-emerald-400 mb-3" />
            <h3 className="font-semibold text-white group-hover:text-emerald-400 transition-colors">Reports</h3>
            <p className="text-sm text-gray-400 mt-1">View scored company dossiers</p>
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
