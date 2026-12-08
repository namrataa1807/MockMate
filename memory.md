# Project memory

## Product intent & audience

- **MockMate** — AI-themed mock interview platform for students preparing for placements/interviews. Final goal: hackathon submission that is working, honest, and deployable — not a paid AI product.
- Core flows: live voice interviews (speech recognition + spoken replies), text interviews, contextual follow-ups, scored evaluations, performance tracking, practice recommendations, profile management.
- Authenticated pages: Dashboard, Start Interview, Interview History, Performance, Practice Recommendations, Profile, Settings.
- Full-stack: Supabase auth + Postgres (RLS); evaluation/recommendations run entirely on the built-in rule-based engine (no paid AI service, ever — user explicitly forbids paid API work, billing, or credits).

## Brand personality & voice

- Professional career-tech, distinctive/editorial — not generic AI SaaS.
- Honesty is a hard requirement: never claim rule-based output is genuine AI; no fabricated stats, AI output, or profile data.
- Disclosure policy (revised): repetitive "Demo mode" labels replaced with a single professional **"Rule-based engine"** badge (interview room + recommendations). Reports retain a permanent, professionally worded disclosure stating evaluation/recommendations use built-in rule-based logic — never remove honest report disclosures.

## Visual design & UX direction

- Palette: warm off-white/cream backgrounds, deep charcoal typography, electric-lime accent.
- Editorial typography, generous whitespace, asymmetrical composition, clear hierarchy.
- Dashboard: editorial layout with performance charts; interview room: immersive, distraction-free; report: per-question score breakdowns, feedback sections.
- Smooth transitions, meaningful animations, clear loading/success/error states.
- Avoid: purple/blue gradients, robot illustrations, repetitive dashboard tiles, template layouts, icon clutter.
- App shell uses layout route with `Outlet`; avatar in nav opens dropdown (name/email, My Profile, Settings, Log out).
- User requires preserving existing design/branding/navigation — no redesigns.

## Decisions, constraints & rationale

- Paid AI integration permanently stopped; live AI path is not a goal. No API keys, billing, or new paid dependencies.
- Rule-based engine (now the permanent engine): shuffled pool of 12 varied questions per category tailored to role; follow-ups anchored to actual answer text (extract phrases from user's words, never invent details); per-answer varied scoring so different answers get different scores/feedback.
- Supabase backend: tables profiles, interviews, interview_questions, interview_answers, performance_reports, practice_recommendations; RLS restricts students to own data.
- Voice mode: browser speech recognition; replay question, mute/unmute interviewer voice, resume greeting controls; permission-denial/unsupported-browser/error handling in place. Resume payload type shared between history and interview room.
- Resume support: unfinished interviews save questions, current index, answers, config; History has "Unfinished interviews" section; completed interviews cannot be resumed.
- Profile page renders saved details with empty/missing-info states; never fabricates student details.
- Reports persist an engine/demo flag in the DB so the disclosure survives across sessions.
- Practice recommendations support persisted completed/dismissed states; avoid repeats; rule-based labelled.
- README completed: problem, solution, features, architecture, stack, setup, limitations — honestly describes rule-based engine.
- Typecheck and production build verified passing after final pass.
- Deployment plan: free static hosting of build output (Netlify/Vercel/Cloudflare Pages) with existing Supabase backend; no env/payment setup needed.

## Open questions & assumptions

- Actual public deployment not yet performed — static host chosen and deployed URL still to be confirmed.
- Remaining fix-list items to confirm against implementation: voice robustness edge cases, evaluation rubric per criteria, Settings privacy audit, full E2E test list.
- Raw audio persistence policy: assumed not stored; only claim this if implementation guarantees it.
- Charting library choice and any schema refinements still open.
- End-to-end flow (text + voice, resume, reports, recommendations) should be smoke-tested on the deployed URL before submission.