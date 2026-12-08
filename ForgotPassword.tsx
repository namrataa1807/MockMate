import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { AuthShell, FormError, FormSuccess } from './AuthShared';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (err) setError(err.message);
    else setSent(true);
    setBusy(false);
  };

  return (
    <AuthShell title="Reset your password" subtitle="We'll email you a link to set a new password.">
      {sent ? (
        <div className="space-y-5">
          <FormSuccess message="If an account exists for that email, a reset link is on its way. Check your inbox (and spam folder)." />
          <Link to="/login" className="btn-ghost w-full justify-center">
            Back to login
          </Link>
        </div>
      ) : (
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
          <button type="submit" disabled={busy} className="btn-accent w-full">
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
          <p className="text-center text-sm text-ink-200">
            <Link to="/login" className="font-semibold text-ink-900 underline decoration-lime-400 decoration-2 underline-offset-4">
              Back to login
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
