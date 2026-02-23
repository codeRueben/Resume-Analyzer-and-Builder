export const TARGET_ROLES = [
  "Software Engineer",
  "Full Stack Developer",
  "Data Analyst",
  "Data Scientist",
  "Data Engineer",
  "Analytics Engineer",
  "Business Intelligence Analyst",
  "Backend Developer",
  "Frontend Developer",
  "Mobile App Developer",
  "iOS Developer",
  "Android Developer",
  "Machine Learning Engineer",
  "AI Engineer",
  "NLP Engineer",
  "Computer Vision Engineer",
  "MLOps Engineer",
  "Prompt Engineer",
  "DevOps Engineer",
  "Site Reliability Engineer",
  "Cloud Engineer",
  "Platform Engineer",
  "Cybersecurity Engineer",
  "Security Analyst",
  "QA Engineer",
  "Test Automation Engineer",
  "Systems Engineer",
  "Solutions Architect",
  "Database Administrator",
  "Network Engineer",
  "Embedded Systems Engineer",
  "IoT Engineer",
  "Blockchain Developer",
  "Game Developer",
  "Technical Product Manager",
  "Engineering Manager",
  "UI/UX Designer",
  "Product Designer",
  "Technical Support Engineer",
  "IT Support Engineer"
] as const;

export type TargetRole = (typeof TARGET_ROLES)[number];

export type AnalysisProvider = "openai" | "ollama" | "mock";

export interface AnalysisResult {
  score: number;
  strengths: string[];
  weaknesses: string[];
  improved_bullets: string[];
  missing_skills: string[];
}

export interface ResumeBuildResult {
  headline: string;
  professional_summary: string;
  core_skills: string[];
  experience_bullets: string[];
  project_bullets: string[];
  education_certifications: string[];
  ats_keywords: string[];
  tailored_resume_markdown: string;
}
