# Smart Resume Improver

A modern full-stack Next.js app that can:

- Analyze a resume against a selected tech role
- Build a tailored, ATS-friendly resume draft for a specific company and job description
- Read resume input from pasted text or uploaded files (`.txt`, `.pdf`, `.doc`, `.docx`, image files)

## Tech Stack

- Next.js (App Router)
- TypeScript
- TailwindCSS
- Built-in API routes (`/app/api`)
- Multi-provider AI: Ollama (local), OpenAI (optional), Mock fallback
- No database (all output is in client state)

## Key Features

- Modern SaaS-style responsive UI
- Dark/light mode
- Broad tech-role support (engineering, data, cloud, security, design, PM, support)
- Resume upload parsing:
  - `.txt`
  - `.pdf`
  - `.doc`
  - `.docx`
  - image OCR (`.png`, `.jpg`, `.jpeg`, `.webp`, etc.)
- Two AI workflows:
  - `Analyze Resume`: score + strengths + weaknesses + improved bullets + missing skills
  - `Build Tailored Resume`: full role/JD/company-specific resume draft and section bullets
- Provider/source badges in UI
- Robust provider fallback: `ollama -> openai -> mock`

## Project Structure

```text
smart-resume-improver/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts
│   │   └── build/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── build-dashboard.tsx
│   ├── insight-card.tsx
│   ├── loading-spinner.tsx
│   ├── results-dashboard.tsx
│   ├── resume-form.tsx
│   ├── score-card.tsx
│   └── theme-toggle.tsx
├── lib/
│   ├── file-extract.ts
│   ├── openai.ts
│   ├── request-parser.ts
│   └── types.ts
├── types/
│   └── pdf-parse.d.ts
├── .env.example
├── package.json
└── ...
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create env file:

```bash
cp .env.example .env.local
```

3. Start app:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000)

## Best Free Setup (Recommended)

1. Install Ollama from [ollama.com](https://ollama.com)
2. Pull model:

```bash
ollama pull llama3.1:8b
```

3. Keep `.env.local` with:

```env
AI_PROVIDER=auto
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.1:8b
OPENAI_API_KEY=
```

This runs real AI locally for free.

## Optional OpenAI Setup

If you want cloud fallback:

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

## Provider Controls

Set `AI_PROVIDER` in `.env.local`:

- `auto`: `ollama -> openai -> mock`
- `ollama`: local only
- `openai`: OpenAI only
- `mock`: deterministic mock output

## API Endpoints

### `POST /api/analyze`

Accepts `multipart/form-data` or JSON.

Fields:

- `resumeText` (optional if file is uploaded)
- `resumeFile` (optional)
- `role` (required)
- `companyName` (optional)
- `jobDescription` (optional)

Response:

```json
{
  "analysis": {
    "score": 82,
    "strengths": ["..."],
    "weaknesses": ["..."],
    "improved_bullets": ["..."],
    "missing_skills": ["..."]
  },
  "provider": "ollama",
  "source": "text+file",
  "fileName": "resume.pdf",
  "fileSource": "pdf"
}
```

### `POST /api/build`

Accepts `multipart/form-data` or JSON.

Fields:

- `resumeText` (optional if file is uploaded)
- `resumeFile` (optional)
- `role` (required)
- `companyName` (optional)
- `jobDescription` (required)

Response:

```json
{
  "build": {
    "headline": "...",
    "professional_summary": "...",
    "core_skills": ["..."],
    "experience_bullets": ["..."],
    "project_bullets": ["..."],
    "education_certifications": ["..."],
    "ats_keywords": ["..."],
    "tailored_resume_markdown": "..."
  },
  "provider": "ollama",
  "source": "file"
}
```

## Notes

- Image OCR can be slower than text/PDF parsing.
- If live providers fail, app falls back to mock output in `auto` mode.
