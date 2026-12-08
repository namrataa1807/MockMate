import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Check, X, Plus, ArrowRight } from 'lucide-react';
import { PageHeading } from './AppLayout';
import { Spinner, ErrorState, DemoBadge } from '@/components/States';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { callAI } from '@/lib/api';
import type { PracticeRecommendation, AIRecommendationsResponse, Interview } from '@/lib/types';

export default function Recommendations() {
  const { profile } = useAuth();
  const [recs, setRecs] = useState<PracticeRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genNote, setGenNote] = useState<string | null>(null);
  const [demo, setDemo] = useState(false);
  const [hasHistory, setHasHistory] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    const [{ data, error: err }, { data: interviews }] = await Promise.all([
      supabase.from('practice_recommendations').select('*').neq('status', 'dismissed').order('created_at', { ascending: false }).limit(20),
      supabase.from('interviews').select('id, status').eq('status', 'completed').limit(5),
    ]);
    if (err) setError('We could not load your practice plan.');
    else setRecs((data ?? []) as PracticeRecommendation[]);
    setHasHistory((interviews ?? []).length > 0);
    setLoading(false);
  };

  useEffect(() => {
    (async () => {
      await load();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generate = async () => {
    setGenerating(true);
    setGenNote(null);
    try {
      // Gather weak areas from scored answers of recent completed interviews
      const { data: interviews } = await supabase
        .from('interviews')
        .select('id, job_role')
        .eq('status', 'completed')
        .order('started_at', { ascending: false })
        .limit(5);
      const list = (interviews ?? []) as Pick<Interview, 'id' | 'job_role'>[];
      const weakSet = new Map<string, number[]>();
      const dimCols = ['relevance_score', 'correctness_score', 'completeness_score', 'clarity_score'] as const;
      let avgScore = 0;
      if (list.length) {
        const { data: reports } = await supabase
          .from('performance_reports')
          .select('overall_score')
          .in('interview_id', list.map((i) => i.id));
        const repList = (reports ?? []) as { overall_score: number }[];
        avgScore = repList.length ? repList.reduce((a, r) => a + r.overall_score, 0) / repList.length : 0;
        const { data: answers } = await supabase
          .from('interview_answers')
          .select('relevance_score, correctness_score, completeness_score, clarity_score')
          .in('interview_id', list.map((i) => i.id));
        for (const col of dimCols) {
          const vals = ((answers ?? {}) as Record<string, unknown>[]).map((a) => a[col] as number | null).filter((v): v is number => v != null);
          if (vals.length) weakSet.set(col, vals);
        }
      }
      const weakAreas = [...weakSet.entries()]
        .map(([col, vals]) => ({ col, avg: vals.reduce((a, b) => a + b, 0) / vals.length }))
        .filter((d) => d.avg < 70)
        .sort((a, b) => a.avg - b.avg)
        .map((d) => d.col.replace('_score', ''));

      const res = await callAI<AIRecommendationsResponse>({
        action: 'recommendations',
        weak_areas: weakAreas.length ? weakAreas : ['completeness'],
        avg_score: Math.round(avgScore),
        recent_roles: list.map((i) => i.job_role),
      });
      setDemo(Boolean(res.demo));
      const existing = new Set(recs.map((r) => r.topic));
      const fresh = (res.recommendations ?? []).filter((r) => r?.topic && !existing.has(r.topic)).slice(0, 4);
      if (fresh.length) {
        const { data: inserted, error: insErr } = await supabase
          .from('practice_recommendations')
          .insert(
            fresh.map((r) => ({
              topic: r.topic,
              reason: r.reason,
              priority: (['high', 'medium', 'low'].includes(r.priority) ? r.priority : 'medium') as 'high' | 'medium' | 'low',
            })),
          )
          .select();
        if (insErr) setGenNote('We generated recommendations but could not save them. Try again.');
        else {
          setRecs((prev) => [...((inserted ?? []) as PracticeRecommendation[]), ...prev]);
          setGenNote('Fresh recommendations added below.');
        }
      } else {
        setGenNote('You are already covered — no new recommendations right now.');
      }
    } catch {
      setGenNote('We could not reach the AI service. Please try again shortly.');
    }
    setGenerating(false);
  };

  const markDone = async (id: string) => {
    await supabase.from('practice_recommendations').update({ status: 'completed' }).eq('id', id);
    setRecs((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'completed' } : r)));
  };

  const dismiss = async (id: string) => {
    await supabase.from('practice_recommendations').update({ status: 'dismissed' }).eq('id', id);
    setRecs((prev) => prev.filter((r) => r.id !== id));
  };

  if (loading) return <Spinner label="Loading your practice plan" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const open = recs.filter((r) => r.status === 'open');
  const done = recs.filter((r) => r.status === 'completed');

  return (
    <>
      <PageHeading
        title="Practice plan"
        sub="Built from your interview results, weak areas and career interests."
        action={
          <button onClick={generate} disabled={generating || !hasHistory} className="btn-accent">
            <Sparkles size={16} /> {generating ? 'Thinking…' : 'Refresh recommendations'}
          </button>
        }
      />

      {!hasHistory ? (
        <div className="card mx-auto max-w-md p-8 text-center">
          <p className="text-sm text-ink-200">
            Complete your first interview and your plan will be generated from how you actually performed.
          </p>
          <Link to="/app/setup" className="btn-accent mt-5">
            Start New Interview <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <>
          {genNote ? (
            <p className="mb-5 rounded-xl border border-ink-900/10 bg-cream-50 px-4 py-3 text-sm text-ink-200">
              {genNote} <DemoBadge demo={demo} />
            </p>
          ) : null}

          <div className="space-y-4">
            {open.length ? (
              open.map((r) => (
                <div key={r.id} className="card flex flex-wrap items-start justify-between gap-4 p-6">
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-display text-base font-bold text-ink-900">{r.topic}</h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest ${
                          r.priority === 'high'
                            ? 'bg-signal-red/10 text-signal-red'
                            : r.priority === 'medium'
                              ? 'bg-signal-amber/10 text-signal-amber'
                              : 'bg-cream-300 text-ink-200'
                        }`}
                      >
                        {r.priority} priority
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-ink-200">{r.reason}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => markDone(r.id)} className="btn-ghost !px-3.5 !text-signal-green">
                      <Check size={15} /> Done
                    </button>
                    <button onClick={() => dismiss(r.id)} className="btn-ghost !px-3.5" aria-label="Dismiss recommendation">
                      <X size={15} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="card p-8 text-center text-sm text-ink-200">
                No open recommendations. Press "Refresh recommendations" above or complete a new interview.
              </div>
            )}

            {done.length ? (
              <div className="card p-6">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink-900">
                  <Check size={16} className="text-signal-green" /> Completed ({done.length})
                </h2>
                <ul className="mt-3 space-y-1.5">
                  {done.map((r) => (
                    <li key={r.id} className="text-sm text-ink-50 line-through">{r.topic}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="mt-8 rounded-2xl bg-ink-900 p-7 text-cream-100">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-cream-50">
              <Plus size={17} className="text-lime-400" /> How this plan works
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-cream-200/80">
              Every time you finish an interview, your scores are compared across relevance, correctness,
              completeness and clarity{profile?.career_interests?.length ? `, and matched against your interests in ${profile.career_interests.slice(0, 2).join(' and ')}` : ''}.
              Topics that keep appearing in your reports become high-priority practice items here.
            </p>
          </div>
        </>
      )}
    </>
  );
}
