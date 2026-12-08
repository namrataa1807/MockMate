import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MessageSquareText, ChevronRight, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { PageHeading } from './AppLayout';
import { Spinner, ErrorState } from '@/components/States';
import { supabase } from '@/lib/supabase';
import { formatDate, scoreColor } from '@/lib/api';
import type { Interview, InterviewQuestion, ConversationTurn } from '@/lib/types';

export default function History() {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from('interviews')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(100);
      if (err) setError('We could not load your interview history.');
      else setInterviews((data ?? []) as Interview[]);
      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner label="Loading your history" />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;

  const completed = interviews.filter((i) => i.status === 'completed');
  const inProgress = interviews.filter((i) => i.status === 'in_progress');

  const resume = async (i: Interview) => {
    const [{ data: questions }, { data: answers }] = await Promise.all([
      supabase.from('interview_questions').select('*').eq('interview_id', i.id).order('question_order'),
      supabase.from('interview_answers').select('question_id, answer_text').eq('interview_id', i.id).order('created_at'),
    ]);
    const qRows = (questions ?? []) as InterviewQuestion[];
    const answerRows = (answers ?? []) as Array<{ question_id: string; answer_text: string }>;
    const primary = qRows.filter((q) => q.question_type !== 'follow_up');
    const answerByQuestion = new Map(answerRows.map((a) => [a.question_id, a.answer_text]));
    const turns: ConversationTurn[] = qRows
      .filter((q) => answerByQuestion.has(q.id))
      .map((q) => ({ question: q.question_text, answer: answerByQuestion.get(q.id)!, questionId: q.id }));
    navigate('/app/interview', {
      state: {
        job_role: i.job_role,
        interview_type: i.interview_type,
        difficulty: i.difficulty,
        duration_minutes: 15,
        interview_mode: i.interview_mode,
        resume: {
          interviewId: i.id,
          config: {
            job_role: i.job_role,
            interview_type: i.interview_type,
            difficulty: i.difficulty,
            duration_minutes: 15,
            interview_mode: i.interview_mode,
          },
          questions: primary.map((q) => q.question_text),
          questionIds: primary.map((q) => q.id),
          turns,
          asked: qRows.map((q) => q.question_text),
        },
      },
    });
  };

  return (
    <>
      <PageHeading title="Interview history" sub={`${completed.length} completed · ${inProgress.length} unfinished`} />
      {inProgress.length ? (
        <div className="card mb-6 overflow-hidden border-lime-500/40">
          <div className="border-b border-ink-900/10 bg-lime-50 px-6 py-4">
            <h2 className="font-display text-base font-bold text-ink-900">Unfinished interviews</h2>
            <p className="mt-0.5 text-xs text-ink-50">Pick up exactly where you stopped — your answers so far are saved.</p>
          </div>
          <ul className="divide-y divide-ink-900/8">
            {inProgress.map((i) => (
              <li key={i.id}>
                <button onClick={() => resume(i)} className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-cream-200/60">
                  <div className="flex min-w-0 items-center gap-4">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${i.interview_mode === 'voice' ? 'bg-ink-900 text-lime-400' : 'bg-cream-300 text-ink-900'}`}>
                      {i.interview_mode === 'voice' ? <Mic size={15} /> : <MessageSquareText size={15} />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-ink-900">{i.job_role}</p>
                      <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-ink-50">
                        {i.interview_type} · {i.difficulty} · started {formatDate(i.started_at)}
                      </p>
                    </div>
                  </div>
                  <span className="btn-accent !px-4 !py-1.5 !text-xs">Resume</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {completed.length >= 2 ? <TrendSummary interviews={completed} /> : null}
      <div className="card mt-6 overflow-hidden">
        {interviews.length ? (
          <ul className="divide-y divide-ink-900/8">
            {interviews.map((i) => (
              <li key={i.id}>
                <button
                  onClick={() => (i.status === 'completed' ? navigate(`/app/report/${i.id}`) : resume(i))}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-cream-200/60"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${i.interview_mode === 'voice' ? 'bg-ink-900 text-lime-400' : 'bg-cream-300 text-ink-900'}`}>
                      {i.interview_mode === 'voice' ? <Mic size={15} /> : <MessageSquareText size={15} />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-ink-900">{i.job_role}</p>
                      <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-ink-50">
                        {i.interview_type} · {i.difficulty} · {formatDate(i.started_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    {i.status === 'completed' ? (
                      <span className={`font-display text-lg font-bold ${scoreColor(i.overall_score ?? 0)}`}>
                        {Math.round(i.overall_score ?? 0)}
                        <span className="ml-1 text-xs text-ink-50">/100</span>
                      </span>
                    ) : (
                      <span className="chip !border-lime-500/50 !bg-lime-50 !text-lime-600">Resume →</span>
                    )}
                    <ChevronRight size={16} className="text-ink-50" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-6 py-14 text-center">
            <p className="text-sm text-ink-200">No interviews yet.</p>
          </div>
        )}
      </div>
    </>
  );
}

function TrendSummary({ interviews }: { interviews: Interview[] }) {
  const sorted = [...interviews].sort((a, b) => new Date(a.started_at).getTime() - new Date(b.started_at).getTime());
  const recent = sorted.slice(-3);
  const older = sorted.slice(0, -3);
  const recentAvg = recent.reduce((a, i) => a + (i.overall_score ?? 0), 0) / recent.length;
  const olderAvg = older.length ? older.reduce((a, i) => a + (i.overall_score ?? 0), 0) / older.length : recentAvg;
  const delta = Math.round(recentAvg - olderAvg);
  const Icon = delta > 2 ? TrendingUp : delta < -2 ? TrendingDown : Minus;
  const tone = delta > 2 ? 'text-signal-green' : delta < -2 ? 'text-signal-red' : 'text-ink-200';
  return (
    <div className="flex items-center gap-3 rounded-xl border border-ink-900/10 bg-cream-50 px-5 py-4">
      <Icon size={20} className={tone} />
      <p className="text-sm text-ink-200">
        {delta > 2
          ? `Your last ${recent.length} interviews average ${Math.round(recentAvg)}/100 — up ${delta} points on your earlier sessions. Keep going.`
          : delta < -2
            ? `Your last ${recent.length} interviews dipped ${Math.abs(delta)} points versus earlier sessions. Review your recent reports for patterns.`
            : 'Your scores are steady across recent sessions.'}
      </p>
    </div>
  );
}
