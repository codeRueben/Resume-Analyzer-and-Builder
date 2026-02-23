"use client";

import { useMemo, useState } from "react";
import { BuildDashboard } from "@/components/build-dashboard";
import { ResumeForm } from "@/components/resume-form";
import { ResultsDashboard } from "@/components/results-dashboard";
import { ThemeToggle } from "@/components/theme-toggle";
import type {
  AnalysisProvider,
  AnalysisResult,
  ResumeBuildResult,
  TargetRole
} from "@/lib/types";

const defaultRole: TargetRole = "Software Engineer";

type InputSource = "text" | "file" | "text+file";

interface RequestMetadata {
  source?: InputSource;
  fileName?: string;
  fileSource?: string;
}

function providerMessage(provider: AnalysisProvider | null): string | null {
  if (!provider) {
    return null;
  }

  if (provider === "ollama") {
    return "Using local Ollama model (free).";
  }

  if (provider === "openai") {
    return "Using OpenAI API.";
  }

  return "Using mock analysis fallback.";
}

function sourceMessage(metadata: RequestMetadata | null): string | null {
  if (!metadata?.source) {
    return null;
  }

  if (metadata.source === "file") {
    const fileLabel = metadata.fileName ? ` (${metadata.fileName})` : "";
    return `Input source: uploaded file${fileLabel}.`;
  }

  if (metadata.source === "text+file") {
    const fileLabel = metadata.fileName ? ` and file (${metadata.fileName})` : " and file";
    return `Input source: merged pasted text${fileLabel}.`;
  }

  return "Input source: pasted text.";
}

export default function Home() {
  const [resumeText, setResumeText] = useState("");
  const [selectedRole, setSelectedRole] = useState<TargetRole>(defaultRole);
  const [companyName, setCompanyName] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [buildResult, setBuildResult] = useState<ResumeBuildResult | null>(null);

  const [analysisProvider, setAnalysisProvider] = useState<AnalysisProvider | null>(null);
  const [buildProvider, setBuildProvider] = useState<AnalysisProvider | null>(null);

  const [analysisMetadata, setAnalysisMetadata] = useState<RequestMetadata | null>(null);
  const [buildMetadata, setBuildMetadata] = useState<RequestMetadata | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isBuilding, setIsBuilding] = useState(false);

  const hasInputSource = Boolean(resumeText.trim() || selectedFile);

  const requestFormData = useMemo(() => {
    return () => {
      const formData = new FormData();
      formData.set("resumeText", resumeText);
      formData.set("role", selectedRole);
      formData.set("companyName", companyName);
      formData.set("jobDescription", jobDescription);

      if (selectedFile) {
        formData.set("resumeFile", selectedFile);
      }

      return formData;
    };
  }, [companyName, jobDescription, resumeText, selectedFile, selectedRole]);

  const analyzeResume = async () => {
    if (!hasInputSource) {
      setError("Provide resume text or upload a file before analyzing.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setAnalysisResult(null);
    setAnalysisProvider(null);
    setAnalysisMetadata(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        body: requestFormData()
      });

      const payload = (await response.json()) as {
        analysis?: AnalysisResult;
        provider?: AnalysisProvider;
        source?: InputSource;
        fileName?: string;
        fileSource?: string;
        error?: string;
      };

      if (!response.ok || !payload.analysis) {
        throw new Error(payload.error ?? "Analysis failed. Please try again.");
      }

      setAnalysisResult(payload.analysis);
      setAnalysisProvider(payload.provider ?? null);
      setAnalysisMetadata({
        source: payload.source,
        fileName: payload.fileName,
        fileSource: payload.fileSource
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unexpected error occurred.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const buildResume = async () => {
    if (!hasInputSource) {
      setError("Provide resume text or upload a file before building a tailored resume.");
      return;
    }

    if (!jobDescription.trim()) {
      setError("Paste the job description before using the resume builder.");
      return;
    }

    setIsBuilding(true);
    setError(null);
    setBuildResult(null);
    setBuildProvider(null);
    setBuildMetadata(null);

    try {
      const response = await fetch("/api/build", {
        method: "POST",
        body: requestFormData()
      });

      const payload = (await response.json()) as {
        build?: ResumeBuildResult;
        provider?: AnalysisProvider;
        source?: InputSource;
        fileName?: string;
        fileSource?: string;
        error?: string;
      };

      if (!response.ok || !payload.build) {
        throw new Error(payload.error ?? "Resume build failed. Please try again.");
      }

      setBuildResult(payload.build);
      setBuildProvider(payload.provider ?? null);
      setBuildMetadata({
        source: payload.source,
        fileName: payload.fileName,
        fileSource: payload.fileSource
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unexpected error occurred.");
    } finally {
      setIsBuilding(false);
    }
  };

  const analysisProviderText = providerMessage(analysisProvider);
  const buildProviderText = providerMessage(buildProvider);
  const analysisSourceText = sourceMessage(analysisMetadata);
  const buildSourceText = sourceMessage(buildMetadata);

  return (
    <main className="relative min-h-screen overflow-x-hidden px-4 py-10 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-[-8rem] h-[22rem] w-[22rem] -translate-x-1/2 rounded-full bg-cyan-400/25 blur-3xl dark:bg-cyan-600/20" />
        <div className="absolute bottom-[-10rem] right-[-6rem] h-[20rem] w-[20rem] rounded-full bg-blue-500/20 blur-3xl dark:bg-blue-700/20" />
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-700 dark:text-cyan-300">AI Career Toolkit</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
              Smart Resume Improver
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-300 sm:text-base">
              Analyze resumes, upload PDF/DOCX/image files, and generate a role + company tailored resume layout
              from job description requirements.
            </p>
          </div>
          <ThemeToggle />
        </header>

        <section className="glass-card p-5 sm:p-8">
          <ResumeForm
            resumeText={resumeText}
            selectedRole={selectedRole}
            companyName={companyName}
            jobDescription={jobDescription}
            selectedFileName={selectedFile?.name ?? null}
            isAnalyzing={isAnalyzing}
            isBuilding={isBuilding}
            onResumeChange={setResumeText}
            onRoleChange={setSelectedRole}
            onCompanyNameChange={setCompanyName}
            onJobDescriptionChange={setJobDescription}
            onFileChange={setSelectedFile}
            onAnalyze={analyzeResume}
            onBuild={buildResume}
          />

          {error ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
              {error}
            </div>
          ) : null}

          {analysisProviderText ? (
            <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50/80 px-4 py-3 text-sm text-cyan-800 dark:border-cyan-900/70 dark:bg-cyan-950/30 dark:text-cyan-200">
              {analysisProviderText}
            </div>
          ) : null}

          {analysisSourceText ? (
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200">
              {analysisSourceText}
            </div>
          ) : null}

          {buildProviderText ? (
            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-sm text-blue-800 dark:border-blue-900/70 dark:bg-blue-950/30 dark:text-blue-200">
              Builder provider: {buildProviderText}
            </div>
          ) : null}

          {buildSourceText ? (
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200">
              Builder source: {buildSourceText.replace(/^Input source:\\s*/i, "")}
            </div>
          ) : null}
        </section>

        {analysisResult ? <ResultsDashboard role={selectedRole} result={analysisResult} /> : null}

        {buildResult ? (
          <BuildDashboard role={selectedRole} companyName={companyName} build={buildResult} />
        ) : null}
      </div>
    </main>
  );
}
