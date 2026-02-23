import { LoadingSpinner } from "@/components/loading-spinner";
import { TARGET_ROLES, TargetRole } from "@/lib/types";

interface ResumeFormProps {
  resumeText: string;
  selectedRole: TargetRole;
  companyName: string;
  jobDescription: string;
  selectedFileName: string | null;
  isAnalyzing: boolean;
  isBuilding: boolean;
  onResumeChange: (value: string) => void;
  onRoleChange: (role: TargetRole) => void;
  onCompanyNameChange: (value: string) => void;
  onJobDescriptionChange: (value: string) => void;
  onFileChange: (file: File | null) => void;
  onAnalyze: () => void;
  onBuild: () => void;
}

export function ResumeForm({
  resumeText,
  selectedRole,
  companyName,
  jobDescription,
  selectedFileName,
  isAnalyzing,
  isBuilding,
  onResumeChange,
  onRoleChange,
  onCompanyNameChange,
  onJobDescriptionChange,
  onFileChange,
  onAnalyze,
  onBuild
}: ResumeFormProps) {
  const isBusy = isAnalyzing || isBuilding;
  const hasSource = Boolean(resumeText.trim() || selectedFileName);
  const canBuild = hasSource && Boolean(jobDescription.trim()) && !isBusy;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onAnalyze();
      }}
      className="space-y-5"
    >
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200" htmlFor="resume-textarea">
          Resume Text (optional when file is uploaded)
        </label>
        <textarea
          id="resume-textarea"
          value={resumeText}
          onChange={(event) => onResumeChange(event.target.value)}
          rows={9}
          placeholder="Paste your resume content here..."
          className="w-full rounded-xl border border-slate-200 bg-white/90 p-4 text-sm text-slate-700 shadow-inner outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-cyan-900"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200" htmlFor="resume-file">
          Upload Resume File (.txt, .pdf, .docx, image)
        </label>
        <input
          id="resume-file"
          type="file"
          accept=".txt,.pdf,.doc,.docx,image/*"
          onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
          className="block w-full cursor-pointer rounded-xl border border-dashed border-slate-300 bg-white/90 px-4 py-3 text-sm text-slate-700 transition hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        />
        {selectedFileName ? (
          <p className="text-xs text-cyan-700 dark:text-cyan-300">Selected file: {selectedFileName}</p>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            If both text and file are provided, the app merges both before analysis/build.
          </p>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200" htmlFor="role-select">
            Target Role
          </label>
          <select
            id="role-select"
            value={selectedRole}
            onChange={(event) => onRoleChange(event.target.value as TargetRole)}
            className="w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-cyan-900"
          >
            {TARGET_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200" htmlFor="company-name">
            Company Name (optional)
          </label>
          <input
            id="company-name"
            value={companyName}
            onChange={(event) => onCompanyNameChange(event.target.value)}
            placeholder="Ex: Google"
            className="w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-cyan-900"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200" htmlFor="job-description">
          Job Description (recommended for analysis, required for builder)
        </label>
        <textarea
          id="job-description"
          value={jobDescription}
          onChange={(event) => onJobDescriptionChange(event.target.value)}
          rows={7}
          placeholder="Paste the target job description to tailor resume output..."
          className="w-full rounded-xl border border-slate-200 bg-white/90 p-4 text-sm text-slate-700 shadow-inner outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-cyan-900"
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <button
          type="submit"
          disabled={!hasSource || isBusy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 font-semibold text-white shadow-lg shadow-cyan-500/25 transition duration-200 hover:-translate-y-0.5 hover:shadow-cyan-500/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isAnalyzing ? <LoadingSpinner /> : null}
          {isAnalyzing ? "Analyzing..." : "Analyze Resume"}
        </button>

        <button
          type="button"
          onClick={onBuild}
          disabled={!canBuild}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-300 bg-white/90 px-5 py-3 font-semibold text-cyan-700 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-cyan-800 dark:bg-slate-900 dark:text-cyan-300 dark:hover:bg-cyan-950/30"
        >
          {isBuilding ? <LoadingSpinner /> : null}
          {isBuilding ? "Building..." : "Build Tailored Resume"}
        </button>
      </div>
    </form>
  );
}
