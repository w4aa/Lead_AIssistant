import Link from "next/link";
import { Zap, Shield, BarChart3, Building2 } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-950">
      <header className="border-b border-gray-800">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-6 w-6 text-emerald-400" />
            <span className="text-lg font-bold text-white">Lead AIssistant</span>
          </div>
          <Link
            href="/auth"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium text-white transition-colors"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            AI-Powered B2B
            <span className="text-emerald-400"> Prospecting Engine</span>
          </h1>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto">
            Discover, profile, score, and report on hundreds of companies automatically.
            Source-cited dossiers, transparent scoring, configurable for any offering.
          </p>
          <div className="mt-8 flex items-center justify-center gap-4">
            <Link
              href="/auth"
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-medium text-white transition-colors"
            >
              Start Prospecting
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Building2,
              title: "Discover & Import",
              description: "Find companies via Google Places or import your CSV. Build lists by category and geography.",
            },
            {
              icon: BarChart3,
              title: "Research & Score",
              description: "AI researches each company, identifies buying signals, and produces a transparent fit score.",
            },
            {
              icon: Shield,
              title: "Source-Cited Reports",
              description: "Every claim carries its source URL. No unsourced assertions. Full audit trail included.",
            },
          ].map((feature) => (
            <div key={feature.title} className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <feature.icon className="h-8 w-8 text-emerald-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
              <p className="text-sm text-gray-400">{feature.description}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-gray-800 py-8">
        <div className="max-w-6xl mx-auto px-6 text-center text-sm text-gray-500">
          Company-level data only. No personal data collected.
        </div>
      </footer>
    </div>
  );
}
