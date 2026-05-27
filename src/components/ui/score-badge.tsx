export function ScoreBadge({ score, classification }: { score: number | null; classification: string | null }) {
  if (score === null) return <span className="text-gray-500 text-sm">—</span>;

  const colorMap: Record<string, string> = {
    hot: "bg-red-500/20 text-red-400 border-red-500/30",
    qualified: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    low_fit: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    disqualified: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  };

  const colors = colorMap[classification || "low_fit"] || colorMap.low_fit;

  return (
    <div className="flex items-center gap-2">
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors}`}>
        {score}
      </span>
      {classification && (
        <span className="text-xs text-gray-400 capitalize">{classification.replace("_", " ")}</span>
      )}
    </div>
  );
}
