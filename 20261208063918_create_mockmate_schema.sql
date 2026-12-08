/*
# Create MockMate schema

1. New Tables
- `profiles`: one row per student (id = auth.users.id). Stores full_name, email,
  college_name, academic_stream, course, specialization, study_year, skills (text[]),
  career_interests (text[]), preferred_roles (text[]), prep_goals, onboarded (bool), created_at.
- `interviews`: one row per interview session. user_id (owner), job_role, interview_type,
  difficulty, interview_mode ('voice'|'text'), status ('in_progress'|'completed'),
  overall_score, started_at, completed_at.
- `interview_questions`: question rows belonging to an interview, with question_text,
  question_type ('hr'|'technical'|'behavioral'|'domain'|'follow_up'), question_order.
- `interview_answers`: the student's answer per question, plus per-dimension scores
  (relevance, correctness, completeness, clarity), feedback text, word_count, duration_seconds.
- `performance_reports`: per-interview report: overall_score, strengths (jsonb),
  weaknesses (jsonb), recommendations (jsonb), topics_to_practice (jsonb), voice_metrics (jsonb), created_at.
- `practice_recommendations`: user-level practice topics: topic, reason, priority, status, created_at.

2. Relationships
- All child tables reference interviews(id) or auth.users(id) with ON DELETE CASCADE.
- Foreign keys enforced with indexes on every user_id / interview_id column.

3. Security
- RLS enabled on every table.
- All policies scoped TO authenticated with auth.uid() ownership predicates.
- Child tables (questions/answers) are scoped through the parent interview's ownership.
- Grants limited to authenticated role + service_role (edge functions).

4. Notes
- practice_recommendations.user_id defaults to auth.uid() so client inserts need not pass it.
- No destructive operations; safe to re-run.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  college_name text NOT NULL,
  academic_stream text NOT NULL,
  course text NOT NULL,
  specialization text,
  study_year text NOT NULL,
  skills text[] NOT NULL DEFAULT '{}',
  career_interests text[] NOT NULL DEFAULT '{}',
  preferred_roles text[] NOT NULL DEFAULT '{}',
  prep_goals text,
  onboarded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS interviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  job_role text NOT NULL,
  interview_type text NOT NULL CHECK (interview_type IN ('HR Interview','Technical Interview','Behavioral Interview','Domain-Specific Interview')),
  difficulty text NOT NULL CHECK (difficulty IN ('Beginner','Intermediate','Advanced')),
  interview_mode text NOT NULL CHECK (interview_mode IN ('voice','text')),
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed')),
  overall_score numeric(5,2),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE TABLE IF NOT EXISTS interview_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  interview_id uuid NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  question_type text NOT NULL,
  question_order integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS interview_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  interview_id uuid NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES interview_questions(id) ON DELETE CASCADE,
  answer_text text NOT NULL,
  relevance_score numeric(5,2),
  correctness_score numeric(5,2),
  completeness_score numeric(5,2),
  clarity_score numeric(5,2),
  feedback text,
  word_count integer,
  duration_seconds integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS performance_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  interview_id uuid NOT NULL UNIQUE REFERENCES interviews(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  overall_score numeric(5,2) NOT NULL,
  strengths jsonb NOT NULL DEFAULT '[]',
  weaknesses jsonb NOT NULL DEFAULT '[]',
  recommendations jsonb NOT NULL DEFAULT '[]',
  topics_to_practice jsonb NOT NULL DEFAULT '[]',
  voice_metrics jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS practice_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  topic text NOT NULL,
  reason text NOT NULL,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('high','medium','low')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','completed','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_interviews_user ON interviews(user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_questions_interview ON interview_questions(interview_id, question_order);
CREATE INDEX IF NOT EXISTS idx_answers_interview ON interview_answers(interview_id);
CREATE INDEX IF NOT EXISTS idx_answers_question ON interview_answers(question_id);
CREATE INDEX IF NOT EXISTS idx_reports_interview ON performance_reports(interview_id);
CREATE INDEX IF NOT EXISTS idx_reports_user ON performance_reports(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_practice_user ON practice_recommendations(user_id, created_at DESC);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE practice_recommendations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON interviews TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON interview_questions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON interview_answers TO authenticated;
GRANT SELECT, INSERT ON performance_reports TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON practice_recommendations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON all tables IN SCHEMA public TO service_role;

DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
CREATE POLICY "Users can read own profile"
ON profiles FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can read own interviews" ON interviews;
CREATE POLICY "Users can read own interviews"
ON interviews FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own interviews" ON interviews;
CREATE POLICY "Users can insert own interviews"
ON interviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own interviews" ON interviews;
CREATE POLICY "Users can update own interviews"
ON interviews FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own interviews" ON interviews;
CREATE POLICY "Users can delete own interviews"
ON interviews FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can read questions of own interviews" ON interview_questions;
CREATE POLICY "Users can read questions of own interviews"
ON interview_questions FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM interviews WHERE interviews.id = interview_questions.interview_id AND interviews.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can insert questions to own interviews" ON interview_questions;
CREATE POLICY "Users can insert questions to own interviews"
ON interview_questions FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM interviews WHERE interviews.id = interview_questions.interview_id AND interviews.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can update questions of own interviews" ON interview_questions;
CREATE POLICY "Users can update questions of own interviews"
ON interview_questions FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM interviews WHERE interviews.id = interview_questions.interview_id AND interviews.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM interviews WHERE interviews.id = interview_questions.interview_id AND interviews.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can delete questions of own interviews" ON interview_questions;
CREATE POLICY "Users can delete questions of own interviews"
ON interview_questions FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM interviews WHERE interviews.id = interview_questions.interview_id AND interviews.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can read answers of own interviews" ON interview_answers;
CREATE POLICY "Users can read answers of own interviews"
ON interview_answers FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM interviews WHERE interviews.id = interview_answers.interview_id AND interviews.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can insert answers to own interviews" ON interview_answers;
CREATE POLICY "Users can insert answers to own interviews"
ON interview_answers FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM interviews WHERE interviews.id = interview_answers.interview_id AND interviews.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can update answers of own interviews" ON interview_answers;
CREATE POLICY "Users can update answers of own interviews"
ON interview_answers FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM interviews WHERE interviews.id = interview_answers.interview_id AND interviews.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM interviews WHERE interviews.id = interview_answers.interview_id AND interviews.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can delete answers of own interviews" ON interview_answers;
CREATE POLICY "Users can delete answers of own interviews"
ON interview_answers FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM interviews WHERE interviews.id = interview_answers.interview_id AND interviews.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can read own reports" ON performance_reports;
CREATE POLICY "Users can read own reports"
ON performance_reports FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own reports" ON performance_reports;
CREATE POLICY "Users can insert own reports"
ON performance_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can read own practice recommendations" ON practice_recommendations;
CREATE POLICY "Users can read own practice recommendations"
ON practice_recommendations FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own practice recommendations" ON practice_recommendations;
CREATE POLICY "Users can insert own practice recommendations"
ON practice_recommendations FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own practice recommendations" ON practice_recommendations;
CREATE POLICY "Users can update own practice recommendations"
ON practice_recommendations FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own practice recommendations" ON practice_recommendations;
CREATE POLICY "Users can delete own practice recommendations"
ON practice_recommendations FOR DELETE TO authenticated USING (auth.uid() = user_id);
