import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Plus } from 'lucide-react';
import { PageHeading } from './AppLayout';
import { Spinner, ErrorState } from '@/components/States';
import { supabase } from '@/lib/supabase';
import { formatDate, scoreColor } from '@/lib/api';
import type { Interview, PerformanceReport, InterviewAnswer } from '@/lib/types';

const DIMENSIONS = ['Relevance', 'Correctness', 'Completeness', 'Clarity'] as const;

export default function Performance() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<PerformanceReport[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [dimensionAverages, setDimensionAverages] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      const [{ data: reportsData, error: e1 }, { data: interviewsData }] = await Promise.all([
        supabase.from('performance_reports').select('*').order('created_at', { ascending: true }).limit(100),
        supabase.from('interviews').select('*').order('started_at', { ascending: false }).limit(100),
      ]);
      if (e1) {
        setError('We could not load your performance data.');
        setLoading(false);
        return;
      }
      const reportList = (reportsData ?? []) as PerformanceReport[];
      const interviewList = (interviewsData ?? []) as Interview[];
      const completedIds = interviewList.filter((i) => i.status === 'completed').map((i) => i.id);
      const averages: Record<string, number> = {};
      if (completedIds.length) {
        const { data: answers } = await supabase
          .from('interview_answers')
          .select('relevance_score, correctness_score, completeness_score, clarity_score')
          .in('interview_id', completedIds);
        const list = (answers ?? []) as InterviewAnswer[];
        const cols: Record<string, keyof InterviewAnswer> = {
          Relevance: 'relevance_score',
          Correctness: 'correctness_score',
          Completeness: 'completeness_score',
          Clarity: 'clarity_score',
        };
        for (const [label, col] of Object.entries(cols)) {
          const vals = list.map((a) => a[col] as number | null).filter((v): v is number => v != null);
          averages[label] = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
        }
      }
      setReports(reportList);
      setInterviews(interviewList);
      setDimensionAverages(averages);
      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner label="Crunching your numbers" />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;

  if (!reports.length) {
    return (
      <>
        <PageHeading title="Performance" sub="Your scores and progress over time." />
        <div className="card mx-auto max-w-md p-10 text-center">
          <p className="text-sm text-ink-200">No completed interviews yet. Your analytics appear after your first report.</p>
          <Link to="/app/setup" className="btn-accent mt-5"><Plus size={16} /> Start New Interview</Link>
        </div>
      </>
    );
  }

  const chartData = reports.map((r, i) => ({
    name: `#${i + 1}`,
    score: Math.round(r.overall_score),
    date: formatDate(r.created_at),
  }));

  const completed = interviews.filter((i) => i.status === 'completed');
  const avgAll = Math.round(reports.reduce((a, r) => a + r.overall_score, 0) / reports.length);
  const best = Math.max(...reports.map((r) => Math.round(r.overall_score)));
  const last3 = reports.slice(-3);
  const firstHalf = reports.slice(0, Math.max(1, Math.floor(reports.length / 2)));
  const secondHalf = reports.slice(Math.max(1, Math.floor(reports.length / 2)));
  const halfAvg = (list: PerformanceReport[]) => Math.round(list.reduce((a, r) => a + r.overall_score, 0) / list.length);
  const improving = reports.length >= 4 ? halfAvg(secondHalf) - halfAvg(firstHalf) : 0;

  // most common practice topics across reports
  const topicCount = new Map<string, number>();
  for (const r of reports) {
    for (const t of (r.topics_to_practice ?? []) as string[]) {
      topicCount.set(t, (topicCount.get(t) ?? 0) + 1);
    }
  }
  const topTopics = [...topicCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <>
      <PageHeading title="Performance" sub={`${reports.length} completed interviews analysed`} />
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          ['Average score', `${avgAll}`, ''],
          ['Best score', `${best}`, ''],
          ['Interviews', `${completed.length}`, ''],
          ['Trend', reports.length >= 4 ? `${improving >= 0 ? '+' : ''}${improving}` : '—', improving > 0 ? 'improving' : improving < 0 ? 'dipping' : ''],
        ].map(([label, value, note]) => (
          <div key={label} className="card p-5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-50">{label}</p>
            <p className={`mt-1 font-display text-3xl font-bold ${label === 'Trend' && improving > 0 ? 'text-signal-green' : label === 'Trend' && improving < 0 ? 'text-signal-red' : 'text-ink-900'}`}>
              {value}{note ? <span className="ml-2 text-xs font-normal text-ink-50">{note}</span> : null}
            </p>
          </div>
        ))}
      </div>

      <div className="card mt-6 p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">Overall score over time</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 15, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="#F3F0E6" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5C635C' }} axisLine={{ stroke: '#E8E4D6' }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5C635C' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v) => [`${v}/100`, 'Overall score']}
                labelFormatter={(_v, payload) => payload?.[0]?.payload?.date ?? ''}
                contentStyle={{ borderRadius: 12, border: '1px solid #E8E4D6', fontSize: 12 }}
              />
              <Line type="monotone" dataKey="score" stroke="#101410" strokeWidth={2.5} dot={{ r: 4, fill: '#C8F04B', stroke: '#101410' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Dimension averages (all interviews)</h2>
          <ul className="mt-4 space-y-3">
            {DIMENSIONS.map((d) => {
              const v = dimensionAverages[d] ?? 0;
              return (
                <li key={d}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-ink-600">{d}</span>
                    <span className={`font-display font-bold ${scoreColor(v)}`}>{v}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream-300">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${v >= 70 ? 'bg-signal-green' : v >= 50 ? 'bg-signal-amber' : 'bg-signal-red'}`}
                      style={{ width: `${v}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Most recommended practice topics</h2>
          {topTopics.length ? (
            <ul className="mt-4 space-y-2.5">
              {topTopics.map(([topic, count]) => (
                <li key={topic} className="flex items-center justify-between gap-3 text-sm text-ink-200">
                  <span>{topic}</span>
                  <span className="chip shrink-0">{count}× recommended</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-ink-50">Topics appear as reports accumulate.</p>
          )}
          <Link to="/app/recommendations" className="mt-4 inline-block font-mono text-[11px] uppercase tracking-widest text-ink-50 hover:text-ink-900">
            Open practice plan →
          </Link>
        </div>
      </div>

      <section className="mt-6">
        <h2 className="font-display text-lg font-bold text-ink-900">Compare recent sessions</h2>
        <div className="card mt-4 overflow-hidden">
          <ul className="divide-y divide-ink-900/8">
            {last3.reverse().map((r) => {
              const iv = interviews.find((i) => i.id === r.interview_id);
              return (
                <li key={r.id}>
                  <button
                    onClick={() => navigate(`/app/report/${r.interview_id}`)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-cream-200/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-ink-900">{iv?.job_role ?? 'Interview'}</p>
                      <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-ink-50">
                        {iv?.interview_type} · {formatDate(r.created_at)}
                      </p>
                    </div>
                    <span className={`font-display text-lg font-bold ${scoreColor(r.overall_score)}`}>{Math.round(r.overall_score)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
