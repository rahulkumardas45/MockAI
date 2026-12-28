# MockAI — AI Resume Analyzer, Mock Interview & Career Assistant

An AI-powered full-stack career preparation platform built with **Next.js 14 (App Router)**, **LangChain**, **Google Gemini AI**, **Neon Serverless PostgreSQL**, **Drizzle ORM**, **Clerk Authentication**, **Docker**, and **GitHub Actions CI/CD**.

MockAI helps candidates audit resumes against target job descriptions using a **RAG (Retrieval-Augmented Generation)** ATS engine, practice realistic **voice-assisted mock interviews** with real-time AI scoring, and get instant technical/career guidance from an **embedded AI Career Chatbot**.

---

## Table of Contents

- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [API Routes](#-api-routes)
- [CI/CD & Docker Pipeline](#-cicd--docker-pipeline)
- [Getting Started (Local Development)](#-getting-started-local-development)
- [Running with Docker](#-running-with-docker)
- [Technical Interview Deep Dive](#-technical-interview-deep-dive)
- [Known Limitations & Future Improvements](#-known-limitations--future-improvements)

---

## Key Features

### 1. RAG-Powered ATS Resume Analyzer (`/dashboard/resume-analyzer`)
- **Multi-format parsing**: Supports **PDF** (`pdf-parse` v2 with `PDFParse`), **DOCX** (`mammoth`), **TXT/MD**, or pasted resume text via `POST /api/analyze-resume`.
- **LangChain RAG Pipeline** (`utils/ragAnalyzer.js`):
  1. **Text Normalization** & keyword extraction from the target Job Description.
  2. **Document Chunking** via `RecursiveCharacterTextSplitter` (`chunkSize: 350`, `chunkOverlap: 60`).
  3. **Vector Embeddings & Retrieval** using `GoogleGenerativeAIEmbeddings` (`gemini-embedding-001`) and an in-memory `LangChainMemoryVectorStore` ranked by **cosine similarity** (top-5 chunks).
  4. **Augmented Generation (LCEL)** via `RunnableSequence` (`PromptTemplate` → `ChatGoogleGenerativeAI` (`gemini-2.5-flash`) → `StringOutputParser`) with automatic fallback to `generateAIContent`.
- **Structured Output**: Computes `ats_score` (0–100), `match_tier`, 5-dimension `score_breakdown`, matched/missing keywords, STAR-method bullet point rewrites, and an ATS compliance checklist, persisted to PostgreSQL (`resumeAnalysis` table).

### 2. AI Mock Interview Studio (`/dashboard/interview/[interviewId]`)
- **Role-Custom Sessions**: Generates tailored technical & behavioral questions for a target job role, tech stack, and experience level (`MockInterview` table).
- **Briefing & Hardware Check**: Webcam and microphone permission verification before entering the interview room.
- **Interactive Interview Room** (`/start`):
  - **Text-to-Speech (TTS)** via browser `window.speechSynthesis` for reading questions aloud.
  - **Speech-to-Text (STT)** via browser `SpeechRecognition` / `webkitSpeechRecognition` with live transcript editing and optional camera preview.
  - **Real-time AI Evaluation**: Evaluates each candidate answer against the model answer via `chatSession`, returning a `1–10` rating and constructive feedback saved to `userAnswer`.
- **Feedback Analytics** (`/feedback`): Collapsible per-question review comparing the candidate's response, ideal answer, AI rating, and improvement notes.

### 3. Embedded AI Career Assistant (`AIChatBot` + `/api/chat`)
- Floating conversational assistant accessible across pages (`components/ai-chatbot/AIChatBot.jsx`).
- Maintains recent chat context (last 10 messages), guides users through MockAI features, answers coding/HR/career questions, and supports English, Hindi, and Hinglish responses.

### 4. Authentication & Route Protection (`middleware.js`)
- Powered by **Clerk** (`@clerk/nextjs` v5) with custom sign-in/sign-up routes and `clerkMiddleware` protecting `/dashboard(.*)`, `/interview(.*)`, and `/resume-analyzer(.*)`.

### 5. Containerized Build & Automated CI/CD
- Multi-stage **Docker** standalone build (`Dockerfile`) and **GitHub Actions** pipeline (`.github/workflows/ci-cd.yml`) covering TypeScript validation, Next.js production build, Docker Hub image publishing, and AWS EC2 SSH deployment.

---

## System Architecture

```mermaid
flowchart TB
    User["Candidate Browser (React 18 / Tailwind / Web Speech API)"] --> Middleware["Clerk Middleware (middleware.js)"]
    Middleware --> AppRouter["Next.js 14 App Router Pages"]
    AppRouter --> ApiRoutes["Next.js API Routes (/app/api/*)"]

    ApiRoutes --> Parser["File Parsers (pdf-parse v2 / mammoth)"]
    Parser --> RAG["LangChain RAG Engine (utils/ragAnalyzer.js)"]
    RAG --> Embed["GoogleGenerativeAIEmbeddings (gemini-embedding-001)"]
    Embed --> VectorStore["LangChainMemoryVectorStore (Cosine Similarity)"]
    VectorStore --> Gemini["Gemini AI + Fallback Chain (utils/GeminiAIModal.js)"]

    ApiRoutes --> Drizzle["Drizzle ORM (utils/db.js)"]
    AppRouter --> Drizzle
    Drizzle --> Neon["Neon Serverless PostgreSQL"]
```

### RAG Resume Analysis Flow

```text
Resume Upload (PDF / DOCX / TXT)
       │
       ▼
Text Extraction (pdf-parse v2 / mammoth) + Normalization
       │
       ▼
RecursiveCharacterTextSplitter (chunkSize=350, overlap=60)
       │
       ▼
GoogleGenerativeAIEmbeddings ("gemini-embedding-001")
       │
       ▼
In-Memory Vector Store ──▶ Cosine Similarity Top-5 Chunks vs JD
       │
       ▼
LCEL Chain (PromptTemplate → ChatGoogleGenerativeAI → StringOutputParser)
  └─ on error ─▶ Fallback to multi-model generateAIContent()
       │
       ▼
Structured JSON (ATS Score, Breakdown, Keywords, STAR Rewrites) ──▶ Neon PostgreSQL
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js `14.2.15` (App Router), React `18`, Tailwind CSS `3.4`, Framer Motion, Radix UI, Lucide Icons, `next-themes`, `sonner` |
| **Backend & APIs** | Next.js Route Handlers (Node.js runtime), `pdf-parse` `2.4.5`, `mammoth` `1.12.2` |
| **AI & RAG** | `langchain`, `@langchain/google-genai`, `@langchain/core`, `@langchain/textsplitters`, `@google/generative-ai` |
| **Database** | Neon Serverless PostgreSQL (`@neondatabase/serverless`), Drizzle ORM (`drizzle-orm`, `drizzle-kit`) |
| **Auth** | Clerk (`@clerk/nextjs` `^5.7.5`) |
| **DevOps & CI/CD** | Docker (multi-stage `node:20-alpine` standalone), GitHub Actions, Docker Hub, AWS EC2 (SSH) |

---

## Project Structure

```text
AI-Resume-Analyzer-and-Mock-Interview/
├── .github/
│   └── workflows/
│       └── ci-cd.yml                      # CI (typecheck/build) + Docker push + EC2 deploy
├── app/
│   ├── (auth)/
│   │   ├── sign-in/[[...sign-in]]/        # Clerk sign-in page
│   │   └── sign-up/[[...sign-up]]/        # Clerk sign-up page
│   ├── api/
│   │   ├── analyze-resume/route.js        # Multipart PDF/DOCX/text upload + RAG ATS analysis
│   │   ├── chat/route.js                  # AI Career Chatbot endpoint
│   │   ├── deleteResumeAnalysis/route.js  # Delete saved resume audit
│   │   ├── fetchResumeAnalyses/route.js   # Fetch user's past resume audits
│   │   └── fetchUserData/route.js         # Fetch user's interview answers
│   ├── dashboard/
│   │   ├── _components/                   # Header, Footer, HeroSection, AddNewInterview, InterviewList/Card
│   │   ├── interview/[interviewId]/
│   │   │   ├── page.jsx                   # Interview briefing & camera/mic check
│   │   │   ├── start/                     # Live interview room (QuestionsSection + RecordAnswerSection)
│   │   │   └── feedback/                  # Per-question AI rating & feedback view
│   │   ├── resume-analyzer/page.jsx       # ATS Resume Analyzer UI & history
│   │   ├── layout.jsx
│   │   └── page.jsx                       # User dashboard
│   ├── about-us/page.js
│   ├── how-it-works/page.js
│   ├── layout.js                          # Root layout (ClerkProvider, ThemeProvider, Header, AIChatBot, Footer)
│   └── page.js                            # Landing page
├── components/
│   ├── ai-chatbot/AIChatBot.jsx           # Floating AI Career Assistant widget
│   ├── ui/                                # Reusable UI primitives (Button, Card, Dialog, Input, Textarea, Sonner)
│   ├── theme-provider.jsx
│   └── ThemeToggle.jsx
├── lib/
│   ├── utils.js
│   └── utils.ts
├── utils/
│   ├── db.js                              # Neon HTTP + Drizzle ORM client
│   ├── schema.js                          # PostgreSQL tables (MockInterview, UserAnswer, ResumeAnalysis)
│   ├── GeminiAIModal.js                   # Gemini client with ordered model fallback chain
│   └── ragAnalyzer.js                     # LangChain chunking, embeddings, cosine vector store & LCEL chain
├── middleware.js                          # Clerk route protection
├── next.config.mjs                        # standalone output + serverComponentsExternalPackages
├── drizzle.config.js                      # Drizzle Kit PostgreSQL config
├── Dockerfile                             # Multi-stage production container (deps -> builder -> runner)
├── .dockerignore
├── .env.example
└── package.json
```

---

## Database Schema

Defined in `utils/schema.js` using Drizzle ORM (`drizzle-orm/pg-core`):

1. **`MockInterview`** — Stores interview sessions (`mockId`, `jobPosition`, `jobDesc`, `jobExperience`, `jsonMockResp`, `createdBy`, `createdAt`).
2. **`userAnswer`** (`UserAnswer`) — Stores candidate answers and AI evaluations (`mockIdRef`, `question`, `correctAns`, `userAns`, `feedback`, `rating`, `userEmail`, `createdAt`).
3. **`resumeAnalysis`** (`ResumeAnalysis`) — Stores resume audits (`resumeId`, `userEmail`, `jobTitle`, `jobDescription`, `resumeFileName`, `resumeRawText`, `atsScore`, `analysisResult` JSON, `createdAt`).

---

## API Routes

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/analyze-resume` | `POST` | Accepts `multipart/form-data` (`file` or `resumeText`, `jobTitle`, `jobDescription`, `userEmail`), parses PDF/DOCX/TXT, runs `analyzeResumeWithRAG`, and stores the audit in `ResumeAnalysis`. |
| `/api/fetchResumeAnalyses` | `POST` | Returns saved resume analyses for `userEmail` ordered by newest first. |
| `/api/deleteResumeAnalysis` | `POST` | Deletes a saved resume analysis by `id` or `resumeId`. |
| `/api/fetchUserData` | `POST` | Returns `UserAnswer` records for `userEmail`. |
| `/api/chat` | `POST` | Accepts `{ messages, userMessage }` and returns an AI assistant reply using the last 10 messages as context. |

---

## CI/CD & Docker Pipeline

Configured in `.github/workflows/ci-cd.yml` (runs on `push` and `pull_request` to `main`):

```text
Push / PR to main
       │
       ▼
[Job 1: ci]
  • actions/checkout@v4 + Node.js 20 (npm cache)
  • npm ci
  • npx tsc --noEmit
  • npm run build (validates Next.js standalone build)
       │
       ▼ (on push to main only)
[Job 2: docker]
  • Docker Buildx + Docker Hub login
  • Multi-stage build (Dockerfile) with NEXT_PUBLIC_* build-args
  • Push tags: <DOCKERHUB_USERNAME>/mockai-app:latest & :<github.sha>
       │
       ▼ (after docker)
[Job 3: deploy — Deploy - AWS EC2 Server]
  • SSH into EC2 via appleboy/ssh-action
  • docker pull, stop/rm old container, docker run on port 3000 with runtime env vars
```

### Required GitHub Repository Secrets
Configure these under **GitHub Repository → Settings → Secrets and variables → Actions**:
- **Application**: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_DRIZZLE_DB_URL`, `NEXT_PUBLIC_GEMINI_API_KEY`
- **Docker Hub**: `DOCKERHUB_USERNAME` (lowercase), `DOCKERHUB_TOKEN`
- **AWS EC2 Deployment**: `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY`

---

## Getting Started (Local Development)

### 1. Clone and Install
```bash
git clone https://github.com/rahulkumardas45/MockAI.git
cd AI-Resume-Analyzer-and-Mock-Interview
npm install
```

### 2. Configure Environment Variables
Create `.env.local` (or `.env`) from `.env.example`:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_DRIZZLE_DB_URL=
NEXT_PUBLIC_GEMINI_API_KEY=
```

### 3. Push Database Schema
*(Note: `drizzle.config.js` reads `.env.local`.)*
```bash
npm run db:push
```

### 4. Run Locally or Build for Production
```bash
npm run dev      # Start development server at http://localhost:3000
npx tsc --noEmit # Run TypeScript check
npm run build    # Build production bundle (.next/standalone)
npm run start    # Start production server
```

---

## Running with Docker

`next.config.mjs` enables `output: "standalone"` and keeps `pdf-parse` and `mammoth` as `serverComponentsExternalPackages`.

```bash
# Build image (NEXT_PUBLIC_* values are baked in at build time)
docker build \
  --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="your_clerk_pk" \
  --build-arg NEXT_PUBLIC_DRIZZLE_DB_URL="your_neon_db_url" \
  --build-arg NEXT_PUBLIC_GEMINI_API_KEY="your_gemini_key" \
  -t mockai-app:local .

# Run container (pass runtime secrets via .env)
docker run -d --name mockai-app -p 3000:3000 --env-file .env mockai-app:local
```

---

## Technical Interview Deep Dive

Use these talking points to explain the engineering decisions, trade-offs, and architecture in technical interviews:

### 1. Why use RAG + In-Memory Vector Search for Resume Analysis?
- **Problem**: Long resumes combined with lengthy job descriptions dilute attention when stuffed directly into a prompt, and keyword matching alone misses semantic equivalents (e.g., *"built containerized CI pipelines"* vs *"Docker/CI/CD"*).
- **Solution (`utils/ragAnalyzer.js`)**: Split the normalized resume into overlapping chunks (`350` chars, `60` overlap) via `RecursiveCharacterTextSplitter`, embed chunks with `gemini-embedding-001`, and compute **cosine similarity** against the job description embedding in `LangChainMemoryVectorStore` to retrieve the top 5 most relevant sections alongside the full context.
- **Trade-off**: Computing embeddings in-memory per request avoids managing an external vector database (Pinecone/pgvector) for single-document uploads (`O(n)` over ~10–30 chunks is sub-second), while if multi-resume cross-search were added later, `pgvector` on Neon PostgreSQL would be the natural upgrade.
- **Resilience**: If the embedding API or LangChain call fails (quota/network), the pipeline gracefully falls back to direct chunks and `generateAIContent()`.

### 2. Why an Ordered Model Fallback Chain (`utils/GeminiAIModal.js`)?
- LLM APIs frequently experience rate limits (`429`), transient `503` errors, or model deprecations.
- `generateAIContent()` iterates through an ordered `CANDIDATE_MODELS` list (`gemini-2.5-flash` → `gemini-3.7-flash` → `gemini-3.8-flash` → `gemini-2.5-pro` → `gemini-2.5-flash-lite` → aliases), ensuring high availability without manual intervention.

### 3. Why Non-Blocking Database Persistence in `/api/analyze-resume`?
- In `app/api/analyze-resume/route.js`, database insertion (`db.insert(ResumeAnalysis)`) is wrapped in its own `try/catch` after AI evaluation succeeds.
- If the database has a transient cold-start or schema issue, the user still receives their ATS analysis in the HTTP 200 response instead of losing an expensive LLM call.

### 4. Next.js + Docker Packaging Decisions (`Dockerfile` & `next.config.mjs`)
- **`output: "standalone"`**: Reduces final Docker image size dramatically by tracing only required production runtime files (`server.js` + minimal `node_modules`) instead of copying the entire `node_modules` directory.
- **`serverComponentsExternalPackages: ['pdf-parse', 'mammoth']`**: Prevents Webpack/Next.js from bundling server-only document parsers and native/worker dependencies (`pdfjs-dist`, `@napi-rs/canvas`), keeping them external in Node.js.
- **Build-time vs Runtime Env Vars**: Next.js inlines `NEXT_PUBLIC_*` variables into the client bundle during `next build`, so `Dockerfile` passes them as `ARG`/`ENV` in the `builder` stage, while `CLERK_SECRET_KEY` stays strictly runtime-only in `docker run`.
- **Non-root Container User**: The runner stage runs as `nextjs` (`uid 1001`) instead of `root` for container security.

### 5. Common Interview Questions & Concise Answers
- **Q: How does speech-to-text work without extra cloud STT costs?**
  - *A*: `RecordAnswerSection.jsx` uses the browser-native `SpeechRecognition` / `webkitSpeechRecognition` API in `continuous` + `interimResults` mode, with a manual textarea fallback if the browser doesn't support Web Speech API.
- **Q: How is authentication enforced?**
  - *A*: `middleware.js` uses Clerk's `clerkMiddleware` and `createRouteMatcher` to protect `/dashboard(.*)`, `/interview(.*)`, and `/resume-analyzer(.*)` at the edge before page rendering.
- **Q: How does your CI/CD pipeline ensure bad builds don't reach production?**
  - *A*: GitHub Actions runs `ci` (`npm ci`, `tsc --noEmit`, `npm run build`) on every PR and push; the `docker` job (`needs: ci`) only builds/pushes images on `push` to `main`, and `deploy` (`needs: docker`) only updates the EC2 container after a verified image push.

---

## Known Limitations & Future Improvements

Mentioning concrete improvements proactively shows senior-level engineering awareness in interviews:
1. **Move DB & Gemini Keys Server-Side**: `NEXT_PUBLIC_DRIZZLE_DB_URL` and `NEXT_PUBLIC_GEMINI_API_KEY` are currently prefixed with `NEXT_PUBLIC_` because client components (`AddNewInterview`, `RecordAnswerSection`, interview pages) query Drizzle/Gemini directly. Moving all DB and Gemini calls into Next.js API Route Handlers or Server Actions and removing the `NEXT_PUBLIC_` prefix eliminates client-side credential exposure.
2. **Server-Side Ownership Checks on API Routes**: Verify Clerk `auth().userId` / email server-side inside `/api/fetchUserData`, `/api/fetchResumeAnalyses`, and `/api/deleteResumeAnalysis` rather than trusting `userEmail` from the request body.
3. **Automated Testing & Linting**: Add an ESLint config (`.eslintrc.json`) so `npm run lint` runs non-interactively in CI, plus unit/integration tests (Vitest/Playwright) in the `ci` job.
4. **Vector Persistence (`pgvector`)**: Store resume embeddings in Neon PostgreSQL with `pgvector` for semantic search across historical resumes and job descriptions.

---

## License

This project is licensed under the MIT License.
