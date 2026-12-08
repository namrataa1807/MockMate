import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Mic, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Left panel */}
      <div className="hidden flex-col justify-between bg-ink-900 p-10 text-cream-100 lg:flex">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-lime-400">
            <Mic size={16} className="text-ink-900" />
          </span>
          <span className="font-display text-xl font-bold text-cream-50">MockMate</span>
        </Link>
        <div>
          <h2 className="max-w-md font-display text-4xl font-bold leading-tight text-cream-50 text-balance">
            The interview room where students rehearse their future.
          </h2>
          <ul className="mt-8 space-y-3 text-sm text-cream-200/80">
            {[
              'Live voice interviews with a natural AI interviewer',
              'Reports scored on relevance, correctness, completeness and clarity',
              'Built for every academic stream and career path',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-lime-400" /> {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-cream-200/40">
          Practice Smart. Interview Confidently.
        </p>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-8 flex items-center justify-center gap-2 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-900">
              <Mic size={14} className="text-lime-400" />
            </span>
            <span className="font-display text-lg font-bold text-ink-900">MockMate</span>
          </Link>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">{title}</h1>
          <p className="mt-2 text-sm text-ink-200">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg border border-signal-red/30 bg-signal-red/10 px-3.5 py-2.5 text-sm text-signal-red">
      <AlertCircle size={16} className="mt-0.5 shrink-0" />
      {message}
    </div>
  );
}

export function FormSuccess({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg border border-signal-green/30 bg-signal-green/10 px-3.5 py-2.5 text-sm text-signal-green">
      <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
      {message}
    </div>
  );
}

export async function ensureProfile(userId: string, email: string, fullName: string): Promise<void> {
  const { data: existing } = await supabase.from('profiles').select('id').eq('id', userId).maybeSingle();
  if (!existing) {
    await supabase.from('profiles').insert({ id: userId, email, full_name: fullName || null });
  }
}

export function useBusy() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  return { busy, setBusy, error, setError, success, setSuccess };
}

export function SubmitButton({ busy, label, className = 'btn-accent mt-2 w-full' }: { busy: boolean; label: string; className?: string }) {
  return (
    <button type="submit" disabled={busy} className={className}>
      {busy ? 'Please wait…' : label}
    </button>
  );
}

export function useFormState(initial: Record<string, string>) {
  const [values, setValues] = useState(initial);
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  return { values, setValues, onChange };
}

export function handleSubmitFactory(fn: (e: FormEvent) => Promise<void>) {
  return fn;
}
