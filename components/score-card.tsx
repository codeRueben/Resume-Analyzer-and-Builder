interface ScoreCardProps {
  score: number;
}

function scoreLabel(score: number) {
  if (score >= 85) return "Excellent fit";
  if (score >= 70) return "Strong potential";
  if (score >= 50) return "Needs polishing";
  return "Needs major improvement";
}

export function ScoreCard({ score }: ScoreCardProps) {
  return (
    <div className="glass-card p-6">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Resume Score</p>
      <div className="mt-3 flex items-end gap-3">
        <span className="font-display text-5xl font-bold text-slate-900 dark:text-slate-100">{score}</span>
        <span className="mb-1 text-lg text-slate-500 dark:text-slate-400">/ 100</span>
      </div>

      <div className="mt-4 h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700">
        <div
          className="h-2.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all duration-700"
          style={{ width: `${score}%` }}
        />
      </div>

      <p className="mt-3 text-sm font-medium text-cyan-700 dark:text-cyan-300">{scoreLabel(score)}</p>
    </div>
  );
}
