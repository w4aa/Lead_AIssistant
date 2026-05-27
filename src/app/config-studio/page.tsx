"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AppLayout } from "@/components/layout/app-layout";
import { GREEN_ENERGY_PRESET, type SellingProposition } from "@/lib/schemas/selling-proposition";
import { Plus, Zap, Trash2, Save } from "lucide-react";

export default function ConfigStudioPage() {
  const [propositions, setPropositions] = useState<SellingProposition[]>([]);
  const [editing, setEditing] = useState<Partial<SellingProposition> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadPropositions();
  }, []);

  async function loadPropositions() {
    const res = await fetch("/api/config");
    if (res.ok) setPropositions(await res.json());
    setLoading(false);
  }

  async function save() {
    if (!editing) return;
    setSaving(true);

    const res = await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });

    if (res.ok) {
      setEditing(null);
      await loadPropositions();
    }
    setSaving(false);
  }

  function loadPreset() {
    setEditing({ ...GREEN_ENERGY_PRESET });
  }

  function addSignal() {
    if (!editing) return;
    setEditing({
      ...editing,
      buying_signals: [...(editing.buying_signals || []), { description: "", weight: "medium" }],
    });
  }

  function removeSignal(index: number) {
    if (!editing) return;
    const signals = [...(editing.buying_signals || [])];
    signals.splice(index, 1);
    setEditing({ ...editing, buying_signals: signals });
  }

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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Config Studio</h1>
            <p className="text-gray-400 mt-1">Define your Selling Propositions</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={loadPreset}
              className="flex items-center gap-2 px-4 py-2 bg-yellow-600/20 text-yellow-400 border border-yellow-600/30 rounded-lg text-sm font-medium hover:bg-yellow-600/30 transition-colors"
            >
              <Zap className="h-4 w-4" />
              Load Green Energy Preset
            </button>
            <button
              onClick={() => setEditing({
                name: "", offering: "", icp: "",
                discovery_terms: [""], target_segments: [],
                buying_signals: [{ description: "", weight: "medium" }],
                disqualifiers: [""], research_questions: [""],
                scoring_rubric: { high_weight: 30, medium_weight: 20, low_weight: 10, threshold_qualified: 60, threshold_hot: 80 },
                catalog: [], report_template_id: "default",
              })}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium text-white transition-colors"
            >
              <Plus className="h-4 w-4" />
              New Proposition
            </button>
          </div>
        </div>

        {propositions.length > 0 && !editing && (
          <div className="grid gap-4">
            {propositions.map((p) => (
              <div key={p.id} className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-white">{p.name}</h3>
                    <p className="text-gray-400 text-sm mt-1">{p.offering}</p>
                    <div className="flex gap-4 mt-3 text-xs text-gray-500">
                      <span>{p.buying_signals.length} signals</span>
                      <span>{p.discovery_terms.length} search terms</span>
                      <span>{p.disqualifiers.length} disqualifiers</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-full text-xs">Active</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {editing && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Name</label>
                <input
                  value={editing.name || ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="e.g. Marketing → Green Energy"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Report Template</label>
                <select
                  value={editing.report_template_id || "default"}
                  onChange={(e) => setEditing({ ...editing, report_template_id: e.target.value })}
                  className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="default">Default Report</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">What you sell (Offering)</label>
              <textarea
                value={editing.offering || ""}
                onChange={(e) => setEditing({ ...editing, offering: e.target.value })}
                rows={2}
                className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                placeholder="Describe your offering..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Ideal Customer Profile (ICP)</label>
              <textarea
                value={editing.icp || ""}
                onChange={(e) => setEditing({ ...editing, icp: e.target.value })}
                rows={2}
                className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                placeholder="Who is a fit?"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Discovery Search Terms (one per line)</label>
              <textarea
                value={(editing.discovery_terms || []).join("\n")}
                onChange={(e) => setEditing({ ...editing, discovery_terms: e.target.value.split("\n").filter(Boolean) })}
                rows={4}
                className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white font-mono text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                placeholder="installatore fotovoltaico {provincia}&#10;impianti fotovoltaici aziende"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-gray-300">Buying Signals</label>
                <button onClick={addSignal} className="text-xs text-emerald-400 hover:text-emerald-300">+ Add signal</button>
              </div>
              <div className="space-y-3">
                {(editing.buying_signals || []).map((signal, i) => (
                  <div key={i} className="flex gap-3">
                    <input
                      value={signal.description}
                      onChange={(e) => {
                        const signals = [...(editing.buying_signals || [])];
                        signals[i] = { ...signals[i], description: e.target.value };
                        setEditing({ ...editing, buying_signals: signals });
                      }}
                      className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="Signal description..."
                    />
                    <select
                      value={signal.weight}
                      onChange={(e) => {
                        const signals = [...(editing.buying_signals || [])];
                        signals[i] = { ...signals[i], weight: e.target.value as "high" | "medium" | "low" };
                        setEditing({ ...editing, buying_signals: signals });
                      }}
                      className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                    <button onClick={() => removeSignal(i)} className="text-gray-500 hover:text-red-400">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Disqualifiers (one per line)</label>
              <textarea
                value={(editing.disqualifiers || []).join("\n")}
                onChange={(e) => setEditing({ ...editing, disqualifiers: e.target.value.split("\n").filter(Boolean) })}
                rows={3}
                className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Research Questions (one per line)</label>
              <textarea
                value={(editing.research_questions || []).join("\n")}
                onChange={(e) => setEditing({ ...editing, research_questions: e.target.value.split("\n").filter(Boolean) })}
                rows={4}
                className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">Scoring Rubric</label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {(["high_weight", "medium_weight", "low_weight", "threshold_qualified", "threshold_hot"] as const).map((key) => (
                  <div key={key}>
                    <label className="block text-xs text-gray-500 mb-1">{key.replace(/_/g, " ")}</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={editing.scoring_rubric?.[key] || 0}
                      onChange={(e) => setEditing({
                        ...editing,
                        scoring_rubric: { ...editing.scoring_rubric!, [key]: parseInt(e.target.value) || 0 },
                      })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-gray-800">
              <button
                onClick={save}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 rounded-lg font-medium text-white transition-colors"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Proposition"}
              </button>
              <button
                onClick={() => setEditing(null)}
                className="px-6 py-2.5 bg-gray-800 hover:bg-gray-700 rounded-lg font-medium text-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {propositions.length === 0 && !editing && (
          <div className="text-center py-16 text-gray-500">
            <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No propositions yet</p>
            <p className="text-sm mt-1">Create one or load the green energy preset to get started</p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function Settings(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}
