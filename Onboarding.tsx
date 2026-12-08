import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { ACADEMIC_STREAMS, STUDY_YEARS, CAREER_ROLES } from '@/lib/constants';

const STEPS = ['About you', 'Studies', 'Skills & interests', 'Goals'];

export default function Onboarding() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: profile?.full_name ?? '',
    college_name: profile?.college_name ?? '',
    academic_stream: profile?.academic_stream ?? '',
    course: profile?.course ?? '',
    specialization: profile?.specialization ?? '',
    study_year: profile?.study_year ?? STUDY_YEARS[0] as string,
    skills: (profile?.skills ?? []).join(', '),
    career_interests: (profile?.career_interests ?? []).join(', '),
    preferred_roles: (profile?.preferred_roles ?? []).join(', '),
    prep_goals: profile?.prep_goals ?? '',
  });

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const rolesForStream = CAREER_ROLES[form.academic_stream] ?? [];

  const validateStep = (): string | null => {
    if (step === 0 && !form.full_name.trim()) return 'Please enter your full name.';
    if (step === 1 && (!form.college_name.trim() || !form.course.trim())) return 'College name and course are required.';
    if (step === 1 && !form.academic_stream) return 'Please choose your academic stream.';
    return null;
  };

  const next = () => {
    const v = validateStep();
    if (v) return setError(v);
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const finish = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!user) return;
    setBusy(true);
    setError(null);
    const payload = {
      id: user.id,
      email: user.email ?? '',
      full_name: form.full_name.trim(),
      college_name: form.college_name.trim(),
      academic_stream: form.academic_stream,
      course: form.course.trim(),
      specialization: form.specialization.trim() || null,
      study_year: form.study_year,
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 30),
      career_interests: form.career_interests.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20),
      preferred_roles: form.preferred_roles.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20),
      prep_goals: form.prep_goals.trim() || null,
      onboarded: true,
    };
    const { error: err } = await supabase.from('profiles').upsert(payload);
    if (err) {
      setError('We could not save your profile. Please try again.');
      setBusy(false);
      return;
    }
    await refreshProfile();
    navigate('/app/dashboard');
  };

  const canPick = (role: string, list: string) => list.split(',').map((s) => s.trim()).includes(role);

  return (
    <div className="min-h-screen bg-cream-100 px-5 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="font-display text-3xl font-bold text-ink-900">Set up your profile</h1>
          <span className="font-mono text-xs uppercase tracking-widest text-ink-50">
            Step {step + 1} / {STEPS.length}
          </span>
        </div>
        <div className="mb-8 flex gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={`h-1.5 rounded-full transition-colors ${i <= step ? 'bg-lime-500' : 'bg-cream-300'}`} />
              <p className={`mt-2 font-mono text-[10px] uppercase tracking-widest ${i === step ? 'text-ink-900' : 'text-ink-50'}`}>{s}</p>
            </div>
          ))}
        </div>

        <form onSubmit={finish} className="card p-7 sm:p-9">
          {error ? (
            <p className="mb-4 rounded-lg border border-signal-red/30 bg-signal-red/10 px-3.5 py-2.5 text-sm text-signal-red">{error}</p>
          ) : null}

          {step === 0 ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="full_name" className="field-label">Full name</label>
                <input id="full_name" className="field-input" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} placeholder="Priya Sharma" />
              </div>
              <p className="text-xs text-ink-50">
                Signed in as <span className="font-medium text-ink-600">{user?.email}</span>
              </p>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="college_name" className="field-label">College name</label>
                <input id="college_name" className="field-input" value={form.college_name} onChange={(e) => set('college_name', e.target.value)} placeholder="City College of Commerce" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="stream" className="field-label">Academic stream</label>
                  <select id="stream" className="field-input" value={form.academic_stream} onChange={(e) => set('academic_stream', e.target.value)}>
                    <option value="">Choose…</option>
                    {ACADEMIC_STREAMS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="year" className="field-label">Year of study</label>
                  <select id="year" className="field-input" value={form.study_year} onChange={(e) => set('study_year', e.target.value)}>
                    {STUDY_YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="course" className="field-label">Course</label>
                  <input id="course" className="field-input" value={form.course} onChange={(e) => set('course', e.target.value)} placeholder="B.Tech, B.Com, BBA, BA…" />
                </div>
                <div>
                  <label htmlFor="spec" className="field-label">Specialization (optional)</label>
                  <input id="spec" className="field-input" value={form.specialization} onChange={(e) => set('specialization', e.target.value)} placeholder="Finance, Machine Design…" />
                </div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <div>
                <label htmlFor="skills" className="field-label">Skills (comma-separated)</label>
                <textarea
                  id="skills"
                  rows={2}
                  className="field-input"
                  value={form.skills}
                  onChange={(e) => set('skills', e.target.value)}
                  placeholder="Financial modelling, Public speaking, Python…"
                />
              </div>
              <div>
                <label htmlFor="interests" className="field-label">Career interests (comma-separated)</label>
                <textarea
                  id="interests"
                  rows={2}
                  className="field-input"
                  value={form.career_interests}
                  onChange={(e) => set('career_interests', e.target.value)}
                  placeholder="Fintech, Data journalism…"
                />
              </div>
              {rolesForStream.length ? (
                <div>
                  <p className="field-label">Suggested roles for your stream — tap to add</p>
                  <div className="flex flex-wrap gap-2">
                    {rolesForStream.map((r) => (
                      <button
                        type="button"
                        key={r}
                        onClick={() => {
                          const cur = form.preferred_roles.split(',').map((s) => s.trim()).filter(Boolean);
                          const nextRoles = cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r];
                          set('preferred_roles', nextRoles.join(', '));
                        }}
                        className={`rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors ${
                          canPick(r, form.preferred_roles)
                            ? 'border-ink-900 bg-ink-900 text-lime-400'
                            : 'border-ink-900/15 bg-white text-ink-200 hover:border-ink-900/40'
                        }`}
                      >
                        {canPick(r, form.preferred_roles) ? <Check size={12} className="mr-1 inline" /> : null}
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <div>
                <label htmlFor="roles" className="field-label">Preferred job roles (comma-separated)</label>
                <input
                  id="roles"
                  className="field-input"
                  value={form.preferred_roles}
                  onChange={(e) => set('preferred_roles', e.target.value)}
                  placeholder="Financial Analyst, Accountant…"
                />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="goals" className="field-label">Interview preparation goals</label>
                <textarea
                  id="goals"
                  rows={4}
                  className="field-input"
                  value={form.prep_goals}
                  onChange={(e) => set('prep_goals', e.target.value)}
                  placeholder="e.g. Clear campus placements for an analyst internship; improve my confidence while speaking."
                />
              </div>
              <p className="text-xs leading-relaxed text-ink-50">
                Your answers shape the questions you get. You can edit everything later from your
                profile page.
              </p>
            </div>
          ) : null}

          <div className="mt-8 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="btn-ghost disabled:invisible"
            >
              <ArrowLeft size={15} /> Back
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={next} className="btn-primary">
                Continue <ArrowRight size={15} />
              </button>
            ) : (
              <button type="submit" disabled={busy} className="btn-accent">
                {busy ? 'Saving…' : 'Finish setup'} <Check size={16} />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
