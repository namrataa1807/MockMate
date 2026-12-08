import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MessageSquareText, Check, ArrowRight, Info } from 'lucide-react';
import { PageHeading } from './AppLayout';
import { useAuth } from '@/lib/auth';
import { CAREER_ROLES, INTERVIEW_TYPES, INTERVIEW_TYPE_DESCRIPTIONS, DIFFICULTY_DESCRIPTIONS, DURATION_OPTIONS } from '@/lib/constants';
import type { InterviewMode, InterviewType, Difficulty } from '@/lib/types';

const DIFFICULTIES: Difficulty[] = ['Beginner', 'Intermediate', 'Advanced'];

export default function Setup() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const suggested = profile?.preferred_roles?.length
    ? profile.preferred_roles
    : (CAREER_ROLES[profile?.academic_stream ?? ''] ?? []).slice(0, 4);

  const [role, setRole] = useState(suggested[0] ?? 'Software Developer');
  const [customRole, setCustomRole] = useState('');
  const [type, setType] = useState<InterviewType>('HR Interview');
  const [difficulty, setDifficulty] = useState<Difficulty>('Beginner');
  const [duration, setDuration] = useState(15);
  const [mode, setMode] = useState<InterviewMode | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (suggested.length && !suggested.includes(role)) setRole(suggested[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = () => {
    const finalRole = customRole.trim() || role;
    if (!finalRole.trim()) {
      setError('Please pick or type a target job role.');
      return;
    }
    if (!mode) {
      setError('Please choose voice or text mode.');
      return;
    }
    navigate('/app/interview', {
      state: {
        job_role: finalRole.trim(),
        interview_type: type,
        difficulty,
        duration_minutes: duration,
        interview_mode: mode,
      },
    });
  };

  const roleChips = [...new Set([...suggested, ...Object.values(CAREER_ROLES).flat()])];

  return (
    <>
      <PageHeading title="Configure your interview" sub="Set the scene — MockMate builds the questions around these choices." />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {/* Role */}
          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink-900">1 · Target job role</h2>
            {suggested.length ? (
              <>
                <p className="mt-1 text-xs text-ink-50">Suggested from your profile</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {suggested.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => { setRole(r); setCustomRole(''); }}
                      className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                        !customRole && role === r
                          ? 'border-ink-900 bg-ink-900 text-lime-400'
                          : 'border-ink-900/15 bg-white text-ink-200 hover:border-ink-900/40'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            <div className="mt-4">
              <label htmlFor="customRole" className="field-label">Or type any other role</label>
              <input
                id="customRole"
                className="field-input"
                placeholder="e.g. UX Researcher, Investment Banking Analyst"
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
              />
            </div>
          </section>

          {/* Category */}
          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink-900">2 · Interview category</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {INTERVIEW_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`rounded-xl border p-4 text-left transition-all ${
                    type === t
                      ? 'border-ink-900 bg-ink-900 text-cream-50 shadow-[4px_4px_0_0_#C8F04B]'
                      : 'border-ink-900/15 bg-white hover:border-ink-900/40'
                  }`}
                >
                  <span className="flex items-center justify-between font-display text-sm font-bold">
                    {t}
                    {type === t ? <Check size={15} className="text-lime-400" /> : null}
                  </span>
                  <span className={`mt-1 block text-xs leading-relaxed ${type === t ? 'text-cream-200/80' : 'text-ink-50'}`}>
                    {INTERVIEW_TYPE_DESCRIPTIONS[t]}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Difficulty + duration */}
          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink-900">3 · Difficulty & duration</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`rounded-xl border p-4 text-left transition-all ${
                    difficulty === d
                      ? 'border-ink-900 bg-ink-900 text-cream-50 shadow-[4px_4px_0_0_#C8F04B]'
                      : 'border-ink-900/15 bg-white hover:border-ink-900/40'
                  }`}
                >
                  <span className="flex items-center justify-between font-display text-sm font-bold">
                    {d}
                    {difficulty === d ? <Check size={15} className="text-lime-400" /> : null}
                  </span>
                  <span className={`mt-1 block text-xs leading-snug ${difficulty === d ? 'text-cream-200/80' : 'text-ink-50'}`}>
                    {DIFFICULTY_DESCRIPTIONS[d]}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-5 flex items-center gap-3">
              <label htmlFor="dur" className="field-label !mb-0">Duration</label>
              <div className="flex flex-wrap gap-2">
                {DURATION_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDuration(d)}
                    className={`rounded-full border px-4 py-1.5 font-mono text-xs transition-colors ${
                      duration === d ? 'border-ink-900 bg-ink-900 text-lime-400' : 'border-ink-900/15 bg-white text-ink-200 hover:border-ink-900/40'
                    }`}
                  >
                    {d} min
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Mode picker + summary */}
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink-900">4 · Interview mode</h2>
            <div className="mt-4 space-y-3">
              <button
                type="button"
                onClick={() => setMode('voice')}
                className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                  mode === 'voice' ? 'border-ink-900 bg-ink-900 text-cream-50 shadow-[4px_4px_0_0_#C8F04B]' : 'border-ink-900/15 bg-white hover:border-ink-900/40'
                }`}
              >
                <Mic size={20} className={mode === 'voice' ? 'mt-0.5 text-lime-400' : 'mt-0.5 text-ink-50'} />
                <span>
                  <span className="font-display text-sm font-bold">Live Voice Interview</span>
                  <span className={`mt-1 block text-xs leading-relaxed ${mode === 'voice' ? 'text-cream-200/80' : 'text-ink-50'}`}>
                    Speak your answers. Needs microphone access and a browser with speech support.
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMode('text')}
                className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                  mode === 'text' ? 'border-ink-900 bg-ink-900 text-cream-50 shadow-[4px_4px_0_0_#C8F04B]' : 'border-ink-900/15 bg-white hover:border-ink-900/40'
                }`}
              >
                <MessageSquareText size={20} className={mode === 'text' ? 'mt-0.5 text-lime-400' : 'mt-0.5 text-ink-50'} />
                <span>
                  <span className="font-display text-sm font-bold">Text-Based Interview</span>
                  <span className={`mt-1 block text-xs leading-relaxed ${mode === 'text' ? 'text-cream-200/80' : 'text-ink-50'}`}>
                    Type your answers. Works in any browser, at your own pace.
                  </span>
                </span>
              </button>
            </div>
          </section>

          <section className="rounded-2xl bg-ink-900 p-6 text-cream-100">
            <h2 className="font-display text-base font-bold text-cream-50">Session summary</h2>
            <dl className="mt-4 space-y-2 font-mono text-xs">
              {[
                ['Role', customRole.trim() || role],
                ['Category', type],
                ['Difficulty', difficulty],
                ['Duration', `${duration} minutes`],
                ['Mode', mode === 'voice' ? 'Live Voice' : mode === 'text' ? 'Text-Based' : 'Not chosen'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-cream-200/10 pb-2">
                  <dt className="uppercase tracking-widest text-cream-200/50">{k}</dt>
                  <dd className="text-right text-cream-50">{v}</dd>
                </div>
              ))}
            </dl>
            {error ? (
              <p className="mt-4 rounded-lg border border-signal-red/40 bg-signal-red/15 px-3 py-2 text-xs text-red-200">{error}</p>
            ) : null}
            <button onClick={start} className="btn-accent mt-5 w-full">
              Start interview <ArrowRight size={16} />
            </button>
            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-cream-200/60">
              <Info size={13} className="mt-0.5 shrink-0 text-lime-400" />
              In voice mode your microphone is only active while the interview room is open and listening is on.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="font-mono text-[10px] uppercase tracking-widest text-ink-50">Explore other roles</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {roleChips.slice(0, 14).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => { setRole(r); setCustomRole(''); }}
                  className="rounded-full border border-ink-900/12 bg-cream-200 px-3 py-1 text-xs text-ink-200 transition-colors hover:border-ink-900/40 hover:text-ink-900"
                >
                  {r}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
