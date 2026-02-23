import { InsightCard } from "@/components/insight-card";
import type { ResumeBuildResult, TargetRole } from "@/lib/types";

interface BuildDashboardProps {
  role: TargetRole;
  companyName: string;
  build: ResumeBuildResult;
}

export function BuildDashboard({ role, companyName, build }: BuildDashboardProps) {
  return (
    <section className="animate-fade-up space-y-5" aria-live="polite">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="glass-card p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Tailored Resume Headline
          </p>
          <h3 className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            {build.headline}
          </h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {companyName
              ? `Optimized for ${companyName} and ${role} requirements.`
              : `Optimized for ${role} requirements.`}
          </p>
        </div>

        <div className="glass-card p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Professional Summary
          </p>
          <p className="mt-3 text-sm text-slate-700 dark:text-slate-200">{build.professional_summary}</p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <InsightCard
          title="Core Skills"
          items={build.core_skills}
          emptyMessage="No core skills were returned."
        />
        <InsightCard
          title="ATS Keywords"
          items={build.ats_keywords}
          emptyMessage="No ATS keywords were returned."
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <InsightCard
          title="Experience Bullets"
          items={build.experience_bullets}
          emptyMessage="No experience bullets were generated."
          ordered
        />
        <InsightCard
          title="Project Bullets"
          items={build.project_bullets}
          emptyMessage="No project bullets were generated."
          ordered
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <InsightCard
          title="Education & Certifications"
          items={build.education_certifications}
          emptyMessage="No education or certification notes were generated."
        />
        <div className="glass-card p-6">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Tailored Resume Layout
          </h3>
          <pre className="mt-4 max-h-[28rem] overflow-auto rounded-xl border border-slate-200 bg-white/80 p-4 text-xs leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200">
            {build.tailored_resume_markdown}
          </pre>
        </div>
      </div>
    </section>
  );
}
