# MockMate — Practice Smart. Interview Confidently.

MockMate is an AI-powered mock interview platform for college students of every academic
stream — engineering, commerce, management, arts, science and more. Students practise
realistic interviews with an AI interviewer (by voice or by text), receive scored feedback
per question, and track their improvement over time.

## Problem statement

Most students walk into their first internship or campus-placement interview having never
been interviewed before. Practising with a friend is awkward, career cells are overloaded,
and human mock interviews are expensive. MockMate gives every student a private interview
room they can enter as often as they need.

## Target audience

Undergraduate and postgraduate students across all academic streams preparing for
internships, campus placements, and first jobs.

## Proposed solution

A web app where a student configures an interview (target role, category, difficulty,
duration, voice or text mode) and sits a simulated interview with an AI interviewer that
speaks questions aloud, listens to spoken answers, asks follow-ups based on what the
student actually said, and produces a structured, honest evaluation report.

## Main features

- Live voice interviews using the browser's speech recognition and speech synthesis
- Text-based interviews with the same conversation logic
- Contextual follow-up questions anchored to the student's own words
- Per-answer scoring: relevance, correctness, completeness, clarity
- Dashboard with score progression, skill balance, and recent activity
- Interview history with resume for unfinished sessions
- Performance analytics and a personalized practice plan
- Profile management and account data deletion

## AI integration and architecture

All AI calls run server-side in a Supabase Edge Function (`supabase/functions/ai-interview`).

- Frontend never sees AI credentials; it calls the edge function with the student's Supabase
  auth token.
- The function calls an OpenAI-compatible chat completions API using an
  `OPENAI_API_KEY` secret, with structured JSON outputs for evaluations.
- If `OPENAI_API_KEY` is not configured, the function falls back to a clearly-labelled demo
  engine (varied rule-based question bank, answer-anchored follow-ups, per-answer rule-based
  scoring). The app shows an honest "Demo mode" badge — it never pretends AI is active.
- The student's own spoken/duration metrics (pace, filler words, structure) are measured in
  the browser from the transcript and stored with the report.

## Technology stack

- React 18 + TypeScript + Vite
- Tailwind CSS, lucide-react icons, Recharts
- Supabase: authentication (email/password), PostgreSQL with row-level security, edge functions

## Setup instructions

1. Install dependencies: `npm install`
2. Connect a Supabase project (the Bolt environment provides this automatically). If you
   are setting up manually, create a project at supabase.com, then set the environment
   variables below.
3. Run the migrations in `supabase/migrations/` against your database (in order).
4. Deploy the edge function: `supabase functions deploy ai-interview` (or via the Bolt
   Supabase tools).
5. Start the dev server: `npm run dev`

## Environment variables required

Frontend (`.env`, safe to expose via Vite):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Backend (Supabase edge function secrets — never in frontend code):

- `OPENAI_API_KEY` — optional. Without it the app runs in demo mode. With it, question
  generation, follow-ups, evaluation and recommendations are AI-generated.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — provided by the
  Supabase platform for edge functions.

### How to add the AI key (beginner-friendly)

1. Create an account at platform.openai.com (this provider offers a small free trial
   allowance for new accounts; no purchase is required to try it — you would only pay if
   you add a credit balance later. MockMate does not activate any paid service for you).
2. In the OpenAI dashboard, open "API keys" and create a new secret key. Copy it.
3. In your Supabase dashboard, go to Edge Functions → Secrets, and add a secret named
   `OPENAI_API_KEY` with the value you copied.
4. Redeploy the edge function so it picks up the secret.

Until that secret exists, MockMate stays in demo mode and labels it visibly.

## Deployment instructions

1. Verify the production build: `npm run build` (outputs to `dist/`).
2. Host the `dist/` folder on any static hosting (Netlify, Vercel, Cloudflare Pages,
   GitHub Pages with a SPA fallback) and add your Supabase URL to the allowed origins.
3. Keep the edge function deployed on Supabase; set its CORS to allow your site's domain
   in production if you tighten it beyond the current `*`.
4. Never commit `.env` or any secret. The repo contains no credentials.

## Limitations

- Voice mode depends on browser speech support (best in Chrome, Edge, Safari); a text
  fallback is provided everywhere.
- Demo mode evaluations are rule-based estimates, not AI judgements, and are labelled as
  such.
- Raw microphone audio is never stored — only the transcribed text of answers is saved for
  evaluation.
- MockMate evaluates interview answers. It does not measure personality and does not
  guarantee placement outcomes.
