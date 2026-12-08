import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { AuthShell, FormError, ensureProfile } from './AuthShared';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { data, error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setError(
        err.message === 'Invalid login credentials'
          ? 'Incorrect email or password. Please try again.'
          : err.message,
      );
      setBusy(false);
      return;
    }
    if (data.user) await ensureProfile(data.user.id, data.user.email ?? email, '');
    setBusy(false);
    navigate('/app/dashboard');
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to continue your interview practice.">
      <form onSubmit={onSubmit} className="space-y-4">
        <FormError message={error} />
        <div>
          <label htmlFor="email" className="field-label">Email</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            className="field-input"
            placeholder="you@college.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="field-label">Password</label>
            <Link to="/forgot-password" className="mb-1.5 font-mono text-[11px] text-ink-50 hover:text-ink-900">
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            className="field-input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" disabled={busy} className="btn-accent w-full">
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-200">
        New to MockMate?{' '}
        <Link to="/register" className="font-semibold text-ink-900 underline decoration-lime-400 decoration-2 underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
