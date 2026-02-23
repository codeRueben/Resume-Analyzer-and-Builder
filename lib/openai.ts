import OpenAI from "openai";
import type {
  AnalysisProvider,
  AnalysisResult,
  ResumeBuildResult,
  TargetRole
} from "@/lib/types";

type ProviderPreference = "auto" | AnalysisProvider;

export interface ResumeContextInput {
  resumeText: string;
  role: TargetRole;
  companyName?: string;
  jobDescription?: string;
}

export interface AnalysisWithProvider {
  analysis: AnalysisResult;
  provider: AnalysisProvider;
}

export interface BuildWithProvider {
  build: ResumeBuildResult;
  provider: AnalysisProvider;
}

interface ProviderJsonResponse {
  jsonText: string;
  provider: AnalysisProvider;
}

const ANALYSIS_SYSTEM_PROMPT = `You are an expert technical resume reviewer and hiring manager advisor.
Evaluate resume quality, ATS readability, and alignment with role, company, and job description.
Rules:
- Return JSON only. No markdown and no extra explanation.
- Score from 0 to 100.
- Keep feedback practical and specific.
- Rewrite bullets with strong action verbs and measurable outcomes.
Use exactly this JSON shape:
{
  "score": number,
  "strengths": string[],
  "weaknesses": string[],
  "improved_bullets": string[],
  "missing_skills": string[]
}`;

const BUILDER_SYSTEM_PROMPT = `You are an elite resume writer for technology jobs.
Build an ATS-friendly, role-tailored resume draft based on candidate material, company context, and job description.
Rules:
- Return JSON only. No markdown wrappers and no extra explanation outside JSON.
- Keep bullets concise, impact-first, and quantified where possible.
- Prioritize role/company-specific alignment and keywords.
Use exactly this JSON shape:
{
  "headline": string,
  "professional_summary": string,
  "core_skills": string[],
  "experience_bullets": string[],
  "project_bullets": string[],
  "education_certifications": string[],
  "ats_keywords": string[],
  "tailored_resume_markdown": string
}`;

const ROLE_SKILLS: Partial<Record<TargetRole, string[]>> = {
  "Software Engineer": ["Algorithms", "Data Structures", "System Design", "Testing", "Git", "CI/CD"],
  "Full Stack Developer": ["React", "Node.js", "TypeScript", "APIs", "SQL", "Cloud"],
  "Data Analyst": ["SQL", "Python", "Tableau", "Power BI", "Excel", "Statistics"],
  "Data Scientist": ["Python", "Machine Learning", "Statistics", "Feature Engineering", "Model Evaluation"],
  "Data Engineer": ["ETL", "Spark", "Airflow", "Data Warehousing", "SQL", "Cloud Pipelines"],
  "Analytics Engineer": ["dbt", "SQL", "Data Modeling", "BI", "Data Quality", "Warehouse Optimization"],
  "Business Intelligence Analyst": ["Power BI", "Tableau", "SQL", "Dashboards", "KPI Design", "Stakeholder Reporting"],
  "Backend Developer": ["Node.js", "APIs", "Databases", "System Design", "Docker", "Authentication"],
  "Frontend Developer": ["JavaScript", "TypeScript", "React", "Next.js", "CSS", "Accessibility"],
  "Mobile App Developer": ["React Native", "Flutter", "iOS", "Android", "API Integration", "App Performance"],
  "iOS Developer": ["Swift", "UIKit", "SwiftUI", "Xcode", "REST APIs", "Performance"],
  "Android Developer": ["Kotlin", "Jetpack", "Android SDK", "REST APIs", "Testing", "Performance"],
  "Machine Learning Engineer": ["Python", "PyTorch", "TensorFlow", "Model Serving", "Feature Stores", "MLOps"],
  "AI Engineer": ["LLMs", "Prompt Engineering", "RAG", "PyTorch", "Model Evaluation", "MLOps"],
  "NLP Engineer": ["Transformers", "Tokenization", "Text Classification", "Embeddings", "LLMs", "Evaluation"],
  "Computer Vision Engineer": ["OpenCV", "CNNs", "PyTorch", "Image Processing", "Object Detection", "Deployment"],
  "MLOps Engineer": ["ML Pipelines", "Docker", "Kubernetes", "Model Monitoring", "CI/CD", "MLflow"],
  "Prompt Engineer": ["Prompt Design", "RAG", "Evaluation", "Guardrails", "A/B Testing", "LLM Ops"],
  "DevOps Engineer": ["Docker", "Kubernetes", "CI/CD", "Terraform", "AWS", "Monitoring"],
  "Site Reliability Engineer": ["SLO/SLI", "Incident Response", "Observability", "Automation", "Kubernetes", "Linux"],
  "Cloud Engineer": ["AWS", "Azure", "GCP", "Networking", "IAM", "Infrastructure as Code"],
  "Platform Engineer": ["Internal Tooling", "Kubernetes", "CI/CD", "Developer Experience", "Observability", "IaC"],
  "Cybersecurity Engineer": ["Threat Modeling", "SIEM", "Vulnerability Management", "IAM", "Incident Response", "Security Testing"],
  "Security Analyst": ["SOC", "SIEM", "Threat Hunting", "Incident Response", "Risk Assessment", "Compliance"],
  "QA Engineer": ["Test Planning", "Regression Testing", "Bug Tracking", "API Testing", "Automation", "Quality Metrics"],
  "Test Automation Engineer": ["Selenium", "Playwright", "Cypress", "API Testing", "CI/CD", "Test Frameworks"],
  "Systems Engineer": ["Linux", "Networking", "Automation", "Monitoring", "Performance Tuning", "Scripting"],
  "Solutions Architect": ["System Design", "Cloud Architecture", "Integration Patterns", "Security", "Scalability", "Stakeholder Communication"],
  "Database Administrator": ["SQL", "Performance Tuning", "Backup/Recovery", "Replication", "Security", "Database Monitoring"],
  "Network Engineer": ["Routing", "Switching", "Firewall", "Network Security", "Troubleshooting", "Monitoring"],
  "Embedded Systems Engineer": ["C/C++", "RTOS", "Microcontrollers", "Firmware", "Hardware Debugging", "Protocols"],
  "IoT Engineer": ["MQTT", "Embedded Linux", "Cloud IoT", "Sensor Integration", "Edge Computing", "Security"],
  "Blockchain Developer": ["Solidity", "Smart Contracts", "Web3", "Cryptography", "EVM", "Security Audits"],
  "Game Developer": ["Unity", "Unreal", "C#", "C++", "Game Physics", "Performance Optimization"],
  "Technical Product Manager": ["Product Strategy", "Roadmapping", "Analytics", "Stakeholder Management", "A/B Testing", "Technical Communication"],
  "Engineering Manager": ["Team Leadership", "Project Delivery", "Hiring", "Architecture Reviews", "Mentorship", "Execution Planning"],
  "UI/UX Designer": ["Wireframing", "Prototyping", "User Research", "Interaction Design", "Design Systems", "Usability Testing"],
  "Product Designer": ["Product Thinking", "Figma", "Design Systems", "User Flows", "Research", "Accessibility"],
  "Technical Support Engineer": ["Troubleshooting", "Customer Communication", "Ticketing", "Root Cause Analysis", "SLA Management", "Documentation"],
  "IT Support Engineer": ["System Administration", "Help Desk", "Networking Basics", "Asset Management", "Troubleshooting", "Security Hygiene"]
};

const FALLBACK_TECH_SKILLS = [
  "Problem Solving",
  "Communication",
  "Version Control",
  "Testing",
  "Documentation",
  "Collaboration"
];

const STOPWORDS = new Set([
  "the",
  "and",
  "with",
  "for",
  "you",
  "your",
  "that",
  "this",
  "from",
  "have",
  "will",
  "are",
  "was",
  "were",
  "our",
  "their",
  "about",
  "into",
  "within",
  "using",
  "used",
  "through",
  "across",
  "role",
  "team",
  "experience",
  "years",
  "year",
  "requirements",
  "candidate",
  "skills",
  "ability",
  "strong",
  "work",
  "job",
  "company"
]);

function getProviderPreference(): ProviderPreference {
  const raw = (process.env.AI_PROVIDER ?? "auto").toLowerCase();

  if (raw === "auto" || raw === "openai" || raw === "ollama" || raw === "mock") {
    return raw;
  }

  return "auto";
}

function getRoleSkills(role: TargetRole): string[] {
  const direct = ROLE_SKILLS[role];
  if (direct && direct.length > 0) {
    return direct;
  }

  const lowerRole = role.toLowerCase();

  if (lowerRole.includes("engineer") || lowerRole.includes("developer")) {
    return ["System Design", "APIs", "Testing", "CI/CD", "Cloud", "Monitoring"];
  }

  if (lowerRole.includes("data") || lowerRole.includes("analytics")) {
    return ["SQL", "Python", "Statistics", "Dashboarding", "Data Modeling", "Experimentation"];
  }

  if (lowerRole.includes("design")) {
    return ["User Research", "Design Systems", "Prototyping", "Usability", "Accessibility", "Collaboration"];
  }

  return FALLBACK_TECH_SKILLS;
}

function sanitizeJsonString(raw: string): string {
  const trimmed = raw.trim();

  if (trimmed.startsWith("```")) {
    return trimmed.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function toSingleLine(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.replace(/\s+/g, " ").trim();
}

function normalizeScore(value: unknown): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
}

function extractKeywordsFromText(text: string, limit = 12): string[] {
  const matches = text.toLowerCase().match(/[a-z][a-z0-9+.#-]{2,}/g) ?? [];
  const counts = new Map<string, number>();

  for (const token of matches) {
    if (STOPWORDS.has(token)) {
      continue;
    }
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([token]) => token)
    .slice(0, limit)
    .map((keyword) => keyword.toUpperCase());
}

function buildContextPrompt(input: ResumeContextInput): string {
  return [
    `Target role: ${input.role}`,
    `Company: ${input.companyName?.trim() || "Not provided"}`,
    `Job description:\n${input.jobDescription?.trim() || "Not provided"}`,
    `Candidate resume source text:\n${input.resumeText}`
  ].join("\n\n");
}

async function generateJsonWithOpenAI(systemPrompt: string, userPrompt: string): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is missing.");
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: systemPrompt
      },
      {
        role: "user",
        content: userPrompt
      }
    ]
  });

  const rawOutput = completion.choices[0]?.message?.content;

  if (!rawOutput) {
    throw new Error("OpenAI did not return analysis content.");
  }

  return rawOutput;
}

async function generateJsonWithOllama(systemPrompt: string, userPrompt: string): Promise<string> {
  const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434";
  const model = process.env.OLLAMA_MODEL ?? "llama3.1:8b";

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 90_000);

  let response: Response;

  try {
    response = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        system: systemPrompt,
        prompt: userPrompt,
        format: "json",
        stream: false,
        options: {
          temperature: 0.2
        }
      }),
      signal: controller.signal
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Ollama request timed out. Try a smaller model.");
    }

    throw new Error("Could not connect to Ollama. Ensure Ollama is running.");
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Ollama error (${response.status}): ${detail || response.statusText}`);
  }

  const payload = (await response.json()) as { response?: string; error?: string };

  if (payload.error) {
    throw new Error(`Ollama error: ${payload.error}`);
  }

  if (!payload.response) {
    throw new Error("Ollama returned empty output.");
  }

  return payload.response;
}

async function generateJsonWithProvider(
  systemPrompt: string,
  userPrompt: string
): Promise<ProviderJsonResponse> {
  const preference = getProviderPreference();

  if (preference === "mock") {
    throw new Error("Mock provider does not generate model JSON.");
  }

  if (preference === "openai") {
    return {
      jsonText: await generateJsonWithOpenAI(systemPrompt, userPrompt),
      provider: "openai"
    };
  }

  if (preference === "ollama") {
    return {
      jsonText: await generateJsonWithOllama(systemPrompt, userPrompt),
      provider: "ollama"
    };
  }

  try {
    return {
      jsonText: await generateJsonWithOllama(systemPrompt, userPrompt),
      provider: "ollama"
    };
  } catch (ollamaError) {
    console.warn("Ollama unavailable; trying OpenAI fallback:", ollamaError);
  }

  if (process.env.OPENAI_API_KEY) {
    return {
      jsonText: await generateJsonWithOpenAI(systemPrompt, userPrompt),
      provider: "openai"
    };
  }

  throw new Error("No live model provider available.");
}

function parseAnalysisResponse(rawJson: string): AnalysisResult {
  let parsed: Partial<AnalysisResult>;

  try {
    parsed = JSON.parse(sanitizeJsonString(rawJson)) as Partial<AnalysisResult>;
  } catch {
    throw new Error("Model returned invalid JSON output for analysis.");
  }

  return {
    score: normalizeScore(parsed.score),
    strengths: toStringArray(parsed.strengths),
    weaknesses: toStringArray(parsed.weaknesses),
    improved_bullets: toStringArray(parsed.improved_bullets),
    missing_skills: toStringArray(parsed.missing_skills)
  };
}

function parseBuildResponse(rawJson: string): ResumeBuildResult {
  let parsed: Partial<ResumeBuildResult>;

  try {
    parsed = JSON.parse(sanitizeJsonString(rawJson)) as Partial<ResumeBuildResult>;
  } catch {
    throw new Error("Model returned invalid JSON output for resume builder.");
  }

  return {
    headline: toSingleLine(parsed.headline),
    professional_summary: toSingleLine(parsed.professional_summary),
    core_skills: toStringArray(parsed.core_skills),
    experience_bullets: toStringArray(parsed.experience_bullets),
    project_bullets: toStringArray(parsed.project_bullets),
    education_certifications: toStringArray(parsed.education_certifications),
    ats_keywords: toStringArray(parsed.ats_keywords),
    tailored_resume_markdown: typeof parsed.tailored_resume_markdown === "string" ? parsed.tailored_resume_markdown.trim() : ""
  };
}

function ensureMinimumAnalysisResult(
  result: AnalysisResult,
  input: ResumeContextInput
): AnalysisResult {
  const roleSkills = getRoleSkills(input.role);
  const jdKeywords = extractKeywordsFromText(input.jobDescription ?? "", 8);

  return {
    score: result.score || 62,
    strengths:
      result.strengths.length > 0
        ? result.strengths
        : [
            "Resume shows relevant experience that can be strengthened with clearer quantified outcomes.",
            "Content includes role-adjacent capabilities with room to sharpen ATS keyword alignment."
          ],
    weaknesses:
      result.weaknesses.length > 0
        ? result.weaknesses
        : [
            "Add more metrics (percent impact, scale, latency, reliability, revenue, or cost savings).",
            "Bring the most role-relevant work to the top and tighten bullet phrasing."
          ],
    improved_bullets:
      result.improved_bullets.length > 0
        ? result.improved_bullets
        : [
            `Delivered measurable ${input.role.toLowerCase()} outcomes by defining KPIs and improving execution quality by 25%.`,
            "Implemented automation that reduced repetitive work and improved release reliability across workflows.",
            "Collaborated with cross-functional stakeholders to ship customer-facing improvements on schedule."
          ],
    missing_skills:
      result.missing_skills.length > 0
        ? result.missing_skills
        : [...roleSkills.slice(0, 4), ...jdKeywords.slice(0, 3)].slice(0, 6)
  };
}

function normalizeBullet(line: string): string {
  const cleaned = line
    .replace(/^[\u2022*]\s*/, "")
    .replace(/^\d+\.\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return "Drove role-specific outcomes through structured execution and measurable impact tracking.";
  }

  return cleaned.endsWith(".") ? cleaned : `${cleaned}.`;
}

function buildTailoredMarkdown(
  input: ResumeContextInput,
  summary: string,
  skills: string[],
  experienceBullets: string[],
  projectBullets: string[],
  educationNotes: string[]
): string {
  const heading = input.companyName?.trim()
    ? `${input.role} Resume - Tailored for ${input.companyName.trim()}`
    : `${input.role} Resume - Tailored`;

  const skillsLine = skills.join(" | ");

  return [
    `# ${heading}`,
    "",
    "## Professional Summary",
    summary,
    "",
    "## Core Skills",
    skillsLine,
    "",
    "## Experience Highlights",
    ...experienceBullets.map((bullet) => `- ${normalizeBullet(bullet)}`),
    "",
    "## Project Highlights",
    ...projectBullets.map((bullet) => `- ${normalizeBullet(bullet)}`),
    "",
    "## Education & Certifications",
    ...educationNotes.map((note) => `- ${normalizeBullet(note)}`)
  ].join("\n");
}

function ensureMinimumBuildResult(
  result: ResumeBuildResult,
  input: ResumeContextInput
): ResumeBuildResult {
  const roleSkills = getRoleSkills(input.role);
  const jdKeywords = extractKeywordsFromText(input.jobDescription ?? "", 10);
  const summary =
    result.professional_summary ||
    `Results-driven ${input.role} candidate with hands-on project delivery experience and a focus on measurable outcomes, clean execution, and cross-functional collaboration.`;

  const skills = (result.core_skills.length > 0 ? result.core_skills : roleSkills).slice(0, 12);
  const experienceBullets =
    result.experience_bullets.length > 0
      ? result.experience_bullets
      : [
          `Led ${input.role.toLowerCase()} initiatives with clear KPIs, improving quality and delivery predictability.`,
          "Implemented automation and process improvements that reduced manual effort and improved reliability.",
          "Collaborated with product and business stakeholders to deliver user-focused outcomes on schedule."
        ];

  const projectBullets =
    result.project_bullets.length > 0
      ? result.project_bullets
      : [
          `Built a role-aligned project showcasing practical ${input.role.toLowerCase()} capabilities and measurable impact.`,
          "Optimized architecture and workflows to improve scalability, maintainability, and performance."
        ];

  const educationNotes =
    result.education_certifications.length > 0
      ? result.education_certifications
      : [
          "Include highest relevant degree and the most role-relevant certifications.",
          "Highlight recent technical coursework or specialization aligned to the target role."
        ];

  const keywords =
    result.ats_keywords.length > 0
      ? result.ats_keywords
      : [...skills.slice(0, 6), ...jdKeywords.slice(0, 6)].slice(0, 10);

  const markdown =
    result.tailored_resume_markdown ||
    buildTailoredMarkdown(input, summary, skills, experienceBullets, projectBullets, educationNotes);

  return {
    headline:
      result.headline ||
      `${input.role}${input.companyName?.trim() ? ` - Tailored for ${input.companyName.trim()}` : ""}`,
    professional_summary: summary,
    core_skills: skills,
    experience_bullets: experienceBullets.slice(0, 8),
    project_bullets: projectBullets.slice(0, 6),
    education_certifications: educationNotes.slice(0, 6),
    ats_keywords: keywords,
    tailored_resume_markdown: markdown
  };
}

function buildMockAnalysis(input: ResumeContextInput): AnalysisResult {
  const text = input.resumeText;
  const lower = text.toLowerCase();
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const quantifiedMatches = text.match(/\b\d+%?\b/g) ?? [];
  const roleSkills = getRoleSkills(input.role);
  const matchedSkills = roleSkills.filter((skill) => lower.includes(skill.toLowerCase()));
  const missingSkills = roleSkills.filter((skill) => !lower.includes(skill.toLowerCase()));

  let score = 56;
  score += Math.min(12, Math.floor(lines.length / 5));
  score += Math.min(12, quantifiedMatches.length * 2);
  score += Math.min(15, Math.round((matchedSkills.length / roleSkills.length) * 15));
  score = Math.max(40, Math.min(93, score));

  return ensureMinimumAnalysisResult(
    {
      score,
      strengths: [
        "Content demonstrates practical project and execution exposure.",
        "Resume includes context that can be sharpened into stronger impact bullets."
      ],
      weaknesses: [
        "Increase role-specific keyword density based on the target job description.",
        "Add more quantified business or technical outcomes to strengthen credibility."
      ],
      improved_bullets: lines.slice(0, 3).map((line) => normalizeBullet(line)),
      missing_skills: missingSkills.slice(0, 6)
    },
    input
  );
}

function buildMockResume(input: ResumeContextInput): ResumeBuildResult {
  const roleSkills = getRoleSkills(input.role);
  const jdKeywords = extractKeywordsFromText(input.jobDescription ?? "", 8);

  const draft: ResumeBuildResult = {
    headline: `${input.role}${input.companyName?.trim() ? ` - ${input.companyName.trim()} Focused` : ""}`,
    professional_summary: `Impact-focused ${input.role} candidate with hands-on delivery experience, strong execution discipline, and the ability to align technical work with business outcomes.`,
    core_skills: [...roleSkills.slice(0, 8), ...jdKeywords.slice(0, 4)].slice(0, 12),
    experience_bullets: [
      `Designed and delivered ${input.role.toLowerCase()} solutions aligned with business priorities and release timelines.`,
      "Improved quality and operational efficiency through measurable process and tooling enhancements.",
      "Partnered across teams to define clear scope, reduce delivery risks, and improve stakeholder confidence."
    ],
    project_bullets: [
      `Built a portfolio-grade ${input.role.toLowerCase()} project demonstrating real-world execution and measurable outcomes.`,
      "Implemented monitoring and iterative optimization to improve reliability and performance over time."
    ],
    education_certifications: [
      "Include degree, key coursework, and role-aligned technical certifications.",
      "Prioritize recent and role-relevant learning achievements."
    ],
    ats_keywords: [...roleSkills.slice(0, 6), ...jdKeywords.slice(0, 4)].slice(0, 10),
    tailored_resume_markdown: ""
  };

  return ensureMinimumBuildResult(draft, input);
}

export async function analyzeResumeWithProvider(
  input: ResumeContextInput
): Promise<AnalysisWithProvider> {
  const preference = getProviderPreference();

  if (preference === "mock") {
    return {
      analysis: buildMockAnalysis(input),
      provider: "mock"
    };
  }

  try {
    const generated = await generateJsonWithProvider(ANALYSIS_SYSTEM_PROMPT, buildContextPrompt(input));
    const parsed = ensureMinimumAnalysisResult(parseAnalysisResponse(generated.jsonText), input);

    return {
      analysis: parsed,
      provider: generated.provider
    };
  } catch (error) {
    if (preference !== "auto") {
      throw error;
    }

    console.warn("Falling back to mock analysis:", error);

    return {
      analysis: buildMockAnalysis(input),
      provider: "mock"
    };
  }
}

export async function buildResumeWithProvider(
  input: ResumeContextInput
): Promise<BuildWithProvider> {
  const preference = getProviderPreference();

  if (preference === "mock") {
    return {
      build: buildMockResume(input),
      provider: "mock"
    };
  }

  try {
    const generated = await generateJsonWithProvider(BUILDER_SYSTEM_PROMPT, buildContextPrompt(input));
    const parsed = ensureMinimumBuildResult(parseBuildResponse(generated.jsonText), input);

    return {
      build: parsed,
      provider: generated.provider
    };
  } catch (error) {
    if (preference !== "auto") {
      throw error;
    }

    console.warn("Falling back to mock builder:", error);

    return {
      build: buildMockResume(input),
      provider: "mock"
    };
  }
}

export async function analyzeResumeWithAI(
  resumeText: string,
  role: TargetRole
): Promise<AnalysisResult> {
  const output = await analyzeResumeWithProvider({ resumeText, role });
  return output.analysis;
}
