import type { AnalysisResult, TargetRole } from "@/lib/types";
import { InsightCard } from "@/components/insight-card";
import { ScoreCard } from "@/components/score-card";

interface ResultsDashboardProps {
  role: TargetRole;
  result: AnalysisResult;
}

export function ResultsDashboard({ role, result }: ResultsDashboardProps) {
  return (
    <section className="animate-fade-up space-y-5" aria-live="polite">
      <div className="grid gap-5 md:grid-cols-2">
        <ScoreCard score={result.score} />

        <div className="glass-card p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Target Role</p>
          <h3 className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">{role}</h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Recommendations below are tailored to this role.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <InsightCard
          title="Strengths"
          items={result.strengths}
          emptyMessage="No clear strengths were detected."
        />
        <InsightCard
          title="Weaknesses"
          items={result.weaknesses}
          emptyMessage="No weaknesses were detected."
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <InsightCard
          title="Improved Bullet Suggestions"
          items={result.improved_bullets}
          emptyMessage="No bullet rewrite suggestions were returned."
          ordered
        />
        <InsightCard
          title="Missing Skills"
          items={result.missing_skills}
          emptyMessage="No missing skills were identified."
        />
      </div>
    </section>
  );
}
