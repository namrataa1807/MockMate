import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { AuthShell, FormError } from './AuthShared';

export default function Register() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setBusy(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (err) {
      setError(
        err.message.includes('already registered')
          ? 'An account with this email already exists. Try logging in instead.'
          : err.message,
      );
      setBusy(false);
      return;
    }
    if (data.user) {
      const { error: pErr } = await supabase.from('profiles').insert({
        id: data.user.id,
        email: data.user.email ?? email.trim(),
        full_name: fullName.trim() || null,
      });
      if (pErr) {
        setError('Account created, but we could not set up your profile. Please log in and complete onboarding.');
        setBusy(false);
        return;
      }
    }
    setBusy(false);
    navigate('/onboarding');
  };

  return (
    <AuthShell title="Create your account" subtitle="Two minutes to set up, free to start practising.">
      <form onSubmit={onSubmit} className="space-y-4">
        <FormError message={error} />
        <div>
          <label htmlFor="name" className="field-label">Full name</label>
          <input
            id="name"
            type="text"
            required
            autoComplete="name"
            className="field-input"
            placeholder="Priya Sharma"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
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
          <label htmlFor="password" className="field-label">Password</label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="field-input"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" disabled={busy} className="btn-accent w-full">
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-200">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-ink-900 underline decoration-lime-400 decoration-2 underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
