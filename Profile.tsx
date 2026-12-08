import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Pencil } from 'lucide-react';
import { PageHeading } from './AppLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { CAREER_ROLES } from '@/lib/constants';

export default function Profile() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    full_name: profile?.full_name ?? '',
    college_name: profile?.college_name ?? '',
    course: profile?.course ?? '',
    specialization: profile?.specialization ?? '',
    study_year: profile?.study_year ?? '',
    skills: (profile?.skills ?? []).join(', '),
    career_interests: (profile?.career_interests ?? []).join(', '),
    preferred_roles: (profile?.preferred_roles ?? []).join(', '),
    prep_goals: profile?.prep_goals ?? '',
  });

  if (!profile) {
    return (
      <>
        <PageHeading title="Your profile" />
        <div className="card mx-auto max-w-md p-10 text-center">
          <p className="text-sm text-ink-200">We could not load your profile. Complete onboarding to set it up.</p>
          <button onClick={() => navigate('/onboarding')} className="btn-accent mt-5">Set up my profile</button>
        </div>
      </>
    );
  }

  const missing: string[] = [];
  if (!profile.college_name) missing.push('college');
  if (!profile.skills?.length) missing.push('skills');
  if (!profile.preferred_roles?.length) missing.push('preferred roles');
  if (!profile.prep_goals) missing.push('goals');

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setBusy(true);
    setError(null);
    if (!form.full_name.trim() || !form.college_name.trim() || !form.course.trim()) {
      setError('Name, college and course are required.');
      setBusy(false);
      return;
    }
    const { error: err } = await supabase
      .from('profiles')
      .update({
        full_name: form.full_name.trim(),
        college_name: form.college_name.trim(),
        course: form.course.trim(),
        specialization: form.specialization.trim() || null,
        study_year: form.study_year || profile.study_year,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 30),
        career_interests: form.career_interests.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20),
        preferred_roles: form.preferred_roles.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20),
        prep_goals: form.prep_goals.trim() || null,
      })
      .eq('id', profile.id);
    if (err) setError('We could not save your changes. Please try again.');
    else {
      await refreshProfile();
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 2500);
    }
    setBusy(false);
  };

  const rows: Array<[string, string]> = [
    ['Email', profile.email],
    ['College', profile.college_name ?? '—'],
    ['Academic stream', profile.academic_stream ?? '—'],
    ['Course', profile.course ? profile.course + (profile.specialization ? ` — ${profile.specialization}` : '') : '—'],
    ['Year of study', profile.study_year ?? '—'],
    ['Skills', profile.skills.length ? profile.skills.join(', ') : '—'],
    ['Career interests', profile.career_interests.length ? profile.career_interests.join(', ') : '—'],
    ['Preferred roles', profile.preferred_roles.length ? profile.preferred_roles.join(', ') : '—'],
    ['Preparation goals', profile.prep_goals ?? '—'],
  ];

  return (
    <>
      <PageHeading
        title="Your profile"
        sub="This shapes the questions your AI interviewer asks."
        action={
          editing ? (
            <button onClick={save} disabled={busy} className="btn-accent">
              <Check size={16} /> {busy ? 'Saving…' : 'Save changes'}
            </button>
          ) : (
            <button onClick={() => setEditing(true)} className="btn-primary">
              <Pencil size={15} /> Edit profile
            </button>
          )
        }
      />

      {missing.length && !editing ? (
        <p className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-signal-amber/40 bg-signal-amber/10 px-4 py-3 text-sm text-ink-600">
          <span>Your profile is missing: {missing.join(', ')}. Adding these makes your interviews more personal.</span>
          <button onClick={() => setEditing(true)} className="shrink-0 font-mono text-[11px] uppercase underline">Fill in now</button>
        </p>
      ) : null}

      {saved ? (
        <p className="mb-5 rounded-xl border border-signal-green/30 bg-signal-green/10 px-4 py-3 text-sm text-signal-green">
          Profile saved.
        </p>
      ) : null}
      {error ? (
        <p className="mb-5 rounded-xl border border-signal-red/30 bg-signal-red/10 px-4 py-3 text-sm text-signal-red">{error}</p>
      ) : null}

      {editing ? (
        <div className="card grid gap-4 p-7 sm:grid-cols-2">
          <div>
            <label htmlFor="full_name" className="field-label">Full name</label>
            <input id="full_name" className="field-input" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} />
          </div>
          <div>
            <label htmlFor="college_name" className="field-label">College</label>
            <input id="college_name" className="field-input" value={form.college_name} onChange={(e) => set('college_name', e.target.value)} />
          </div>
          <div>
            <label htmlFor="course" className="field-label">Course</label>
            <input id="course" className="field-input" value={form.course} onChange={(e) => set('course', e.target.value)} />
          </div>
          <div>
            <label htmlFor="specialization" className="field-label">Specialization</label>
            <input id="specialization" className="field-input" value={form.specialization} onChange={(e) => set('specialization', e.target.value)} />
          </div>
          <div>
            <label htmlFor="study_year" className="field-label">Year</label>
            <select id="study_year" className="field-input" value={form.study_year} onChange={(e) => set('study_year', e.target.value)}>
              {['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'].map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="skills" className="field-label">Skills (comma-separated)</label>
            <input id="skills" className="field-input" value={form.skills} onChange={(e) => set('skills', e.target.value)} />
          </div>
          <div>
            <label htmlFor="career_interests" className="field-label">Career interests (comma-separated)</label>
            <input id="career_interests" className="field-input" value={form.career_interests} onChange={(e) => set('career_interests', e.target.value)} />
          </div>
          <div>
            <label htmlFor="preferred_roles" className="field-label">Preferred roles (comma-separated)</label>
            <input id="preferred_roles" className="field-input" value={form.preferred_roles} onChange={(e) => set('preferred_roles', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="prep_goals" className="field-label">Preparation goals</label>
            <textarea id="prep_goals" rows={3} className="field-input" value={form.prep_goals} onChange={(e) => set('prep_goals', e.target.value)} />
          </div>
          <p className="text-xs text-ink-50 sm:col-span-2">
            Want different role suggestions? Your stream is <span className="font-medium text-ink-600">{profile.academic_stream ?? 'not set'}</span>
            {profile.academic_stream && CAREER_ROLES[profile.academic_stream] ? ` — suggested roles: ${CAREER_ROLES[profile.academic_stream].join(', ')}` : ''}.
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="flex items-center gap-5 border-b border-ink-900/10 bg-ink-900 p-7">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-lime-400 font-display text-2xl font-bold text-ink-900">
              {(profile.full_name ?? 'S').trim().charAt(0).toUpperCase()}
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold text-cream-50">{profile.full_name ?? 'Student'}</h2>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-lime-400">
                {profile.course ?? 'Course not set'}{profile.specialization ? ` · ${profile.specialization}` : ''} · {profile.study_year ?? ''}
              </p>
            </div>
          </div>
          <dl className="divide-y divide-ink-900/8">
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-1 px-7 py-4 sm:grid-cols-[200px_1fr] sm:gap-6">
                <dt className="font-mono text-[11px] uppercase tracking-widest text-ink-50">{k}</dt>
                <dd className="text-sm text-ink-600">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={() => navigate('/onboarding')} className="btn-ghost">
          Re-run full onboarding
        </button>
      </div>
    </>
  );
}
