import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link as RouterLink, Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Lightbulb,
  Target,
  MessageSquareQuote,
  Gauge,
  ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { PageHeading } from './AppLayout';
import { Spinner, ErrorState, DemoBadge, RuleEngineBadge } from '@/components/States';
import { supabase } from '@/lib/supabase';
import { formatDate, scoreColor, formatDuration } from '@/lib/api';
import type { Interview, InterviewQuestion, InterviewAnswer, PerformanceReport } from '@/lib/types';

type ReportData = {
  interview: Interview;
  report: PerformanceReport;
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
};

export default function Report() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [demo, setDemo] = useState<boolean>(false);
  const [showDemoNote, setShowDemoNote] = useState(
    (window.history.state?.usr as { demo?: boolean } | null)?.demo ?? false,
  );

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      const { data: interview, error: e1 } = await supabase
        .from('interviews')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (e1 || !interview) {
        setError('We could not find this interview report.');
        setLoading(false);
        return;
      }
      const [{ data: report }, { data: questions }, { data: answers }] = await Promise.all([
        supabase.from('performance_reports').select('*').eq('interview_id', id).maybeSingle(),
        supabase.from('interview_questions').select('*').eq('interview_id', id).order('question_order'),
        supabase.from('interview_answers').select('*').eq('interview_id', id).order('created_at'),
      ]);
      if (!report) {
        setError('The evaluation for this interview is not ready. If you just finished, try again in a moment.');
        setLoading(false);
        return;
      }
      setDemo(Boolean((report as PerformanceReport).demo));
      setData({
        interview: interview as Interview,
        report: report as PerformanceReport,
        questions: (questions ?? []) as InterviewQuestion[],
        answers: (answers ?? []) as InterviewAnswer[],
      });
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <Spinner label="Loading your report" />;
  if (error || !data) return <ErrorState message={error ?? 'Report not found.'} onRetry={() => navigate('/app/history')} />;

  const { interview, report, answers } = data;
  const scored = answers.filter((a) => a.relevance_score != null);
  const dimensionData = [
    { name: 'Relevance', value: avg(scored.map((a) => a.relevance_score)) },
    { name: 'Correctness', value: avg(scored.map((a) => a.correctness_score)) },
    { name: 'Completeness', value: avg(scored.map((a) => a.completeness_score)) },
    { name: 'Clarity', value: avg(scored.map((a) => a.clarity_score)) },
  ];
  const voiceMetrics = report.voice_metrics;

  return (
    <>
      <PageHeading
        title="Interview report"
        sub={`${interview.job_role} · ${interview.interview_type} · ${interview.difficulty} · ${formatDate(interview.started_at)}`}
        action={
          <RouterLink to="/app/history" className="btn-ghost">
            Back to history
          </RouterLink>
        }
      />

      {demo || showDemoNote ? (
        <div className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-signal-amber/40 bg-signal-amber/10 px-4 py-3">
          <p className="text-sm text-ink-600">
            <RuleEngineBadge /> — the evaluation and recommendations in this report were produced by
            MockMate's built-in rule-based logic, not a live AI service. Scores and feedback are
            estimates based on answer length, structure and content patterns.
          </p>
          <button onClick={() => setShowDemoNote(false)} className="shrink-0 font-mono text-[11px] uppercase text-ink-50 underline">
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Overall + dimensions */}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <div className="flex flex-col items-center justify-center rounded-2xl bg-ink-900 p-8 text-center">
          <p className="font-mono text-[11px] uppercase tracking-widest text-cream-200/60">Overall performance</p>
          <p className="mt-3 font-display text-7xl font-bold text-lime-400">{Math.round(report.overall_score)}</p>
          <p className="mt-1 font-mono text-xs text-cream-200/60">out of 100</p>
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-cream-200/70">
            Based on {answers.length} answered {answers.length === 1 ? 'question' : 'questions'} in the{' '}
            {interview.interview_mode === 'voice' ? 'live voice' : 'text'} interview.
          </p>
          <Link to="/app/setup" className="btn-accent mt-6">
            Practise again <ArrowRight size={15} />
          </Link>
        </div>

        <div className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
            <Gauge size={18} className="text-lime-600" /> Evaluation breakdown
          </h2>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dimensionData} margin={{ top: 5, right: 10, bottom: 0, left: -22 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5C635C' }} axisLine={{ stroke: '#E8E4D6' }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5C635C' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [`${v}/100`, 'Average']} contentStyle={{ borderRadius: 12, border: '1px solid #E8E4D6', fontSize: 12 }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {dimensionData.map((d, i) => (
                    <Cell key={i} fill={d.value >= 70 ? '#4E9A5B' : d.value >= 50 ? '#E8A33D' : '#D2543E'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {voiceMetrics ? (
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-ink-900/10 pt-4">
              {[
                ['Speaking pace', voiceMetrics.pace ?? '—'],
                ['Filler words', String(voiceMetrics.filler_word_count ?? '—')],
                ['Answer structure', voiceMetrics.structure != null ? `${voiceMetrics.structure}/100` : '—'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-cream-200 p-3 text-center">
                  <p className="font-mono text-[9px] uppercase tracking-widest text-ink-50">{k}</p>
                  <p className="mt-1 font-display text-sm font-bold text-ink-900">{v}</p>
                </div>
              ))}
              <p className="col-span-3 text-[11px] leading-relaxed text-ink-50">
                Voice metrics are estimated from your transcribed answers and answer durations; they are only
                shown when they can be measured reliably.
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Strengths / weaknesses / recommendations / topics */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
            <CheckCircle2 size={18} className="text-signal-green" /> Strengths
          </h2>
          <ul className="mt-3 space-y-2">
            {report.strengths.length ? report.strengths.map((s, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink-200"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal-green" />{s}</li>
            )) : <li className="text-sm text-ink-50">Not enough data yet.</li>}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
            <AlertTriangle size={18} className="text-signal-amber" /> Weaknesses
          </h2>
          <ul className="mt-3 space-y-2">
            {report.weaknesses.length ? report.weaknesses.map((s, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink-200"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal-amber" />{s}</li>
            )) : <li className="text-sm text-ink-50">Not enough data yet.</li>}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
            <Lightbulb size={18} className="text-lime-600" /> Suggested improvements
          </h2>
          <ul className="mt-3 space-y-2">
            {report.recommendations.map((s, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink-200"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-500" />{s}</li>
            ))}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
            <Target size={18} className="text-lime-600" /> Practice topics & next steps
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {report.topics_to_practice.map((t, i) => (
              <span key={i} className="chip !bg-cream-200">{t}</span>
            ))}
          </div>
          <Link to="/app/recommendations" className="mt-4 flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-ink-50 hover:text-ink-900">
            See your practice plan <ChevronRight size={13} />
          </Link>
        </section>
      </div>

      {/* Question by question */}
      <section className="mt-6">
        <h2 className="font-display text-xl font-bold text-ink-900">Question-by-question feedback</h2>
        <div className="mt-4 space-y-4">
          {answers.length ? answers.map((a, i) => {
            const q = data.questions.find((x) => x.id === a.question_id);
            const scores = [a.relevance_score, a.correctness_score, a.completeness_score, a.clarity_score].filter((s): s is number => s != null);
            const answerAvg = scores.length ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : null;
            return (
              <div key={a.id} className="card p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <p className="max-w-2xl font-display text-sm font-bold text-ink-900">
                    <span className="mr-2 font-mono text-xs text-lime-600">Q{i + 1}</span>
                    {q?.question_text ?? a.question_id}
                  </p>
                  {answerAvg != null ? (
                    <span className={`font-display text-xl font-bold ${scoreColor(answerAvg)}`}>{answerAvg}</span>
                  ) : null}
                </div>
                <p className="mt-3 flex gap-2 rounded-xl bg-cream-200 p-4 text-sm leading-relaxed text-ink-200">
                  <MessageSquareQuote size={15} className="mt-0.5 shrink-0 text-ink-50" />
                  {a.answer_text}
                </p>
                {a.feedback ? (
                  <p className="mt-3 border-l-2 border-lime-500 pl-3 text-sm leading-relaxed text-ink-600">{a.feedback}</p>
                ) : null}
                {scores.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[
                      ['Relevance', a.relevance_score],
                      ['Correctness', a.correctness_score],
                      ['Completeness', a.completeness_score],
                      ['Clarity', a.clarity_score],
                    ].map(([label, val]) => (
                      <span key={String(label)} className={`chip ${val == null ? 'opacity-50' : ''}`}>
                        {label}: {val != null ? Math.round(val as number) : '—'}
                      </span>
                    ))}
                    <span className="chip">{a.word_count ?? 0} words</span>
                    {a.duration_seconds ? <span className="chip">{formatDuration(a.duration_seconds)}</span> : null}
                  </div>
                ) : null}
              </div>
            );
          }) : (
            <p className="card p-6 text-sm text-ink-50">No answers were recorded for this interview.</p>
          )}
        </div>
      </section>
    </>
  );
}

function avg(values: Array<number | null | undefined>): number {
  const nums = (values ?? []).filter((v): v is number => v != null);
  if (!nums.length) return 0;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}
