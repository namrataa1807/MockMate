import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  FileText,
  Star,
  ArrowUpRight,
  Target,
  Flame,
  ClipboardList,
  ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { PageHeading } from './AppLayout';
import { Spinner, ErrorState } from '@/components/States';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { formatDate, scoreColor } from '@/lib/api';
import type { Interview, PerformanceReport, PracticeRecommendation, InterviewAnswer } from '@/lib/types';

type DashData = {
  interviews: Interview[];
  reports: PerformanceReport[];
  recs: PracticeRecommendation[];
  dimensionAverages: { dimension: string; score: number }[];
};

const DIMENSION_LABELS: Record<string, string> = {
  relevance_score: 'Relevance',
  correctness_score: 'Correctness',
  completeness_score: 'Completeness',
  clarity_score: 'Clarity',
};

export default function Dashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      const [{ data: interviews, error: e1 }, { data: reports, error: e2 }, { data: recs, error: e3 }] =
        await Promise.all([
          supabase.from('interviews').select('*').order('started_at', { ascending: false }).limit(50),
          supabase.from('performance_reports').select('*').order('created_at', { ascending: false }).limit(50),
          supabase.from('practice_recommendations').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(6),
        ]);
      if (e1 || e2 || e3) {
        setError('We could not load your dashboard. Please refresh.');
        setLoading(false);
        return;
      }
      const interviewList = (interviews ?? []) as Interview[];
      const completedIds = interviewList.filter((i) => i.status === 'completed').map((i) => i.id);
      let dimensionAverages: { dimension: string; score: number }[] = [];
      if (completedIds.length) {
        const { data: answers } = await supabase
          .from('interview_answers')
          .select('relevance_score, correctness_score, completeness_score, clarity_score')
          .in('interview_id', completedIds);
        const list = (answers ?? []) as InterviewAnswer[];
        dimensionAverages = Object.entries(DIMENSION_LABELS).map(([col, label]) => {
          const vals = list.map((a) => a[col as keyof InterviewAnswer] as number | null).filter((v): v is number => v != null);
          return {
            dimension: label,
            score: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0,
          };
        });
      }
      setData({
        interviews: interviewList,
        reports: (reports ?? []) as PerformanceReport[],
        recs: (recs ?? []) as PracticeRecommendation[],
        dimensionAverages,
      });
      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner label="Preparing your dashboard" />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;

  const completed = data!.interviews.filter((i) => i.status === 'completed');
  const avgScore = completed.length
    ? Math.round(completed.reduce((a, i) => a + (i.overall_score ?? 0), 0) / completed.length)
    : null;

  const trendData = [...data!.reports]
    .reverse()
    .map((r, idx) => ({
      name: `#${idx + 1}`,
      score: Math.round(r.overall_score),
    }));

  const bestDimension = [...data!.dimensionAverages].sort((a, b) => b.score - a.score)[0];
  const worstDimension = [...data!.dimensionAverages].filter((d) => d.score > 0).sort((a, b) => a.score - b.score)[0];
  const recentCompleted = completed.slice(0, 5);

  const firstName = (profile?.full_name ?? 'there').split(' ')[0];

  return (
    <>
      <PageHeading
        title={`Hi ${firstName}, ready to practise?`}
        sub={`${profile?.course ?? 'Student'}${profile?.specialization ? ` · ${profile.specialization}` : ''} · ${profile?.college_name ?? ''}`}
        action={
          <Link to="/app/setup" className="btn-accent">
            <Plus size={16} /> Start New Interview
          </Link>
        }
      />

      {/* Stat strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card flex items-center gap-4 p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-900 text-lime-400"><FileText size={20} /></span>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-50">Interviews completed</p>
            <p className="font-display text-3xl font-bold text-ink-900">{completed.length}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-900 text-lime-400"><Star size={20} /></span>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-50">Average score</p>
            <p className={`font-display text-3xl font-bold ${avgScore != null ? scoreColor(avgScore) : 'text-ink-900'}`}>
              {avgScore != null ? `${avgScore}` : '—'}<span className="text-base text-ink-50">/100</span>
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-900 text-lime-400"><Target size={20} /></span>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-50">Practice topics open</p>
            <p className="font-display text-3xl font-bold text-ink-900">{data!.recs.length}</p>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink-900">Score progression</h2>
            <Link to="/app/performance" className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-ink-50 hover:text-ink-900">
              All performance <ChevronRight size={13} />
            </Link>
          </div>
          {trendData.length >= 2 ? (
            <div className="mt-5 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 5, right: 10, bottom: 0, left: -18 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5C635C' }} axisLine={{ stroke: '#E8E4D6' }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5C635C' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v) => [`${v}/100`, 'Score']}
                    contentStyle={{ borderRadius: 12, border: '1px solid #E8E4D6', fontSize: 12 }}
                  />
                  <Line type="monotone" dataKey="score" stroke="#101410" strokeWidth={2.5} dot={{ r: 4, fill: '#C8F04B', stroke: '#101410' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-8 pb-8 text-center text-sm text-ink-50">
              Complete at least two interviews to see your progression chart.
            </p>
          )}
        </div>

        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Skill balance</h2>
          {data!.dimensionAverages.some((d) => d.score > 0) ? (
            <div className="mt-2 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={data!.dimensionAverages} outerRadius="72%">
                  <PolarGrid stroke="#E8E4D6" />
                  <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#3A413A' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar dataKey="score" stroke="#101410" strokeWidth={2} fill="#C8F04B" fillOpacity={0.55} />
                  <Tooltip formatter={(v) => [`${v}/100`, 'Average']} contentStyle={{ borderRadius: 12, border: '1px solid #E8E4D6', fontSize: 12 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-8 pb-16 text-center text-sm text-ink-50">
              Your evaluation breakdown appears here after your first interview.
            </p>
          )}
        </div>
      </div>

      {/* Strengths / weaknesses / recs */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink-900">
            <Flame size={16} className="text-lime-600" /> Strongest area
          </h2>
          {bestDimension ? (
            <p className="mt-3 text-sm text-ink-200">
              <span className="font-display text-2xl font-bold text-ink-900">{bestDimension.dimension}</span> — averaging {bestDimension.score}/100 across your interviews. Keep leaning on it.
            </p>
          ) : (
            <p className="mt-3 text-sm text-ink-50">Complete your first interview to see this.</p>
          )}
        </div>
        <div className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink-900">
            <Target size={16} className="text-signal-amber" /> Needs improvement
          </h2>
          {worstDimension ? (
            <p className="mt-3 text-sm text-ink-200">
              <span className="font-display text-2xl font-bold text-ink-900">{worstDimension.dimension}</span> — averaging {worstDimension.score}/100. Focus here for the biggest score gains.
            </p>
          ) : (
            <p className="mt-3 text-sm text-ink-50">Complete your first interview to see this.</p>
          )}
        </div>
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink-900">
              <ClipboardList size={16} className="text-lime-600" /> Recommended practice
            </h2>
            <Link to="/app/recommendations" className="font-mono text-[10px] uppercase tracking-widest text-ink-50 hover:text-ink-900">
              View all
            </Link>
          </div>
          {data!.recs.length ? (
            <ul className="mt-3 space-y-2.5">
              {data!.recs.slice(0, 3).map((r) => (
                <li key={r.id} className="text-sm text-ink-200">
                  <span className="font-medium text-ink-900">{r.topic}</span>
                  <span className={`ml-2 font-mono text-[10px] uppercase ${r.priority === 'high' ? 'text-signal-red' : r.priority === 'medium' ? 'text-signal-amber' : 'text-ink-50'}`}>
                    {r.priority}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-ink-50">
              {completed.length ? 'All caught up — start a new interview to generate more.' : 'Recommendations appear after your first interview.'}
            </p>
          )}
        </div>
      </div>

      {/* Recent activity */}
      <div className="mt-6 card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-900/10 px-6 py-4">
          <h2 className="font-display text-lg font-bold text-ink-900">Recent interview activity</h2>
          <Link to="/app/history" className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-ink-50 hover:text-ink-900">
            Full history <ChevronRight size={13} />
          </Link>
        </div>
        {recentCompleted.length ? (
          <ul className="divide-y divide-ink-900/8">
            {recentCompleted.map((i) => {
              const report = data!.reports.find((r) => r.interview_id === i.id);
              return (
                <li key={i.id}>
                  <button
                    onClick={() => navigate(`/app/report/${i.id}`)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-cream-200/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-ink-900">{i.job_role}</p>
                      <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-ink-50">
                        {i.interview_type} · {i.difficulty} · {formatDate(i.started_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`font-display text-lg font-bold ${scoreColor(i.overall_score ?? 0)}`}>
                        {Math.round(i.overall_score ?? 0)}
                      </span>
                      <ArrowUpRight size={16} className="text-ink-50" />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-ink-200">No interviews yet. Your first one takes about 10 minutes.</p>
            <Link to="/app/setup" className="btn-accent mt-4">
              <Plus size={16} /> Start your first interview
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
