import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Mic, LogOut, Menu, X, UserRound, Settings as SettingsIcon } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

const publicLinks = [
  { to: '/features', label: 'Features' },
  { to: '/how-it-works', label: 'How it works' },
];

const appLinks = [
  { to: '/app/dashboard', label: 'Dashboard' },
  { to: '/app/setup', label: 'New Interview' },
  { to: '/app/history', label: 'History' },
  { to: '/app/performance', label: 'Performance' },
  { to: '/app/recommendations', label: 'Practice' },
  { to: '/app/profile', label: 'Profile' },
];

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-900">
        <Mic size={15} className="text-lime-400" />
      </span>
      <span className="font-display text-lg font-bold tracking-tight text-ink-900">
        Mock<span className="text-lime-600">Mate</span>
      </span>
    </Link>
  );
}

export function PublicNav() {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `font-display text-sm font-medium transition-colors hover:text-ink-900 ${isActive ? 'text-ink-900 underline decoration-lime-400 decoration-2 underline-offset-8' : 'text-ink-50'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-ink-900/10 bg-cream-100/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-shell items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex">
          {publicLinks.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkCls}>
              {l.label}
            </NavLink>
          ))}
          {session ? (
            <Link to="/app/dashboard" className="btn-primary !py-2">
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className={linkCls({ isActive: false })}>
                Log in
              </Link>
              <Link to="/register" className="btn-primary !py-2">
                Start free
              </Link>
            </>
          )}
        </nav>
        <button
          className="rounded-md p-2 text-ink-900 md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open ? (
        <div className="border-t border-ink-900/10 bg-cream-100 px-5 pb-4 pt-2 md:hidden">
          {publicLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-2 py-2.5 font-display text-sm text-ink-600 hover:bg-cream-200"
            >
              {l.label}
            </Link>
          ))}
          {session ? (
            <Link to="/app/dashboard" onClick={() => setOpen(false)} className="btn-primary mt-2 w-full">
              Dashboard
            </Link>
          ) : (
            <div className="mt-2 flex flex-col gap-2">
              <Link to="/login" onClick={() => setOpen(false)} className="btn-ghost w-full justify-center">
                Log in
              </Link>
              <Link to="/register" onClick={() => setOpen(false)} className="btn-accent w-full justify-center">
                Start free
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </header>
  );
}

export function AppNav() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `block rounded-lg px-3 py-2 font-display text-sm transition-colors md:inline md:rounded-full md:px-3.5 md:py-1.5 ${
      isActive
        ? 'bg-ink-900 text-lime-400'
        : 'text-ink-200 hover:bg-cream-200 hover:text-ink-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-ink-900/10 bg-cream-100/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-shell items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">
          {appLinks.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkCls}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Link to="/app/settings" className="font-mono text-[11px] uppercase tracking-widest text-ink-50 hover:text-ink-900">
            Settings
          </Link>
          <div className="relative" ref={menuRef}>
            <span
              role="button"
              tabIndex={0}
              aria-label="Open profile menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              onKeyDown={(e) => e.key === 'Enter' && setMenuOpen((v) => !v)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-lime-400 font-display text-sm font-bold text-ink-900 transition-shadow hover:ring-2 hover:ring-lime-500"
              title={profile?.full_name ?? 'Student'}
            >
              {(profile?.full_name ?? 'S').trim().charAt(0).toUpperCase()}
            </span>
            {menuOpen ? (
              <div className="absolute right-0 top-10 z-50 w-60 animate-fade-up overflow-hidden rounded-xl border border-ink-900/10 bg-white shadow-xl">
                <div className="border-b border-ink-900/10 bg-cream-100 px-4 py-3">
                  <p className="truncate font-display text-sm font-bold text-ink-900">{profile?.full_name ?? 'Student'}</p>
                  <p className="truncate text-xs text-ink-50">{profile?.email}</p>
                </div>
                <button
                  onClick={() => { setMenuOpen(false); navigate('/app/profile'); }}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-ink-600 transition-colors hover:bg-cream-200"
                >
                  <UserRound size={15} /> My profile
                </button>
                <button
                  onClick={() => { setMenuOpen(false); navigate('/app/settings'); }}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-ink-600 transition-colors hover:bg-cream-200"
                >
                  <SettingsIcon size={15} /> Settings
                </button>
                <button
                  onClick={() => { setMenuOpen(false); handleSignOut(); }}
                  className="flex w-full items-center gap-2.5 border-t border-ink-900/10 px-4 py-2.5 text-sm text-signal-red transition-colors hover:bg-cream-200"
                >
                  <LogOut size={15} /> Log out
                </button>
              </div>
            ) : null}
          </div>
          <button onClick={handleSignOut} aria-label="Sign out" className="rounded-full p-2 text-ink-50 transition-colors hover:bg-cream-200 hover:text-ink-900">
            <LogOut size={17} />
          </button>
        </div>
        <button
          className="rounded-md p-2 text-ink-900 md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open ? (
        <div className="border-t border-ink-900/10 bg-cream-100 px-5 pb-4 pt-2 md:hidden">
          {appLinks.map((l) => (
            <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)} className={linkCls}>
              {l.label}
            </NavLink>
          ))}
          <NavLink to="/app/settings" onClick={() => setOpen(false)} className={linkCls}>
            Settings
          </NavLink>
          <button onClick={handleSignOut} className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 font-display text-sm text-signal-red hover:bg-cream-200">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      ) : null}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-ink-900/10 bg-ink-900 text-cream-200">
      <div className="mx-auto grid max-w-shell gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400">
              <Mic size={15} className="text-ink-900" />
            </span>
            <span className="font-display text-lg font-bold text-cream-50">MockMate</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream-200/70">
            Practice Smart. Interview Confidently. AI-powered mock interviews built for college
            students of every academic stream.
          </p>
        </div>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-cream-200/50">Product</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link to="/features" className="hover:text-lime-400">Features</Link></li>
            <li><Link to="/how-it-works" className="hover:text-lime-400">How it works</Link></li>
            <li><Link to="/register" className="hover:text-lime-400">Create account</Link></li>
            <li><Link to="/login" className="hover:text-lime-400">Log in</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-cream-200/50">Good to know</p>
          <p className="mt-4 text-xs leading-relaxed text-cream-200/60">
            MockMate helps you practise. It evaluates interview answers — it does not measure
            personality or guarantee placement outcomes.
          </p>
        </div>
      </div>
      <div className="border-t border-cream-200/10">
        <p className="mx-auto max-w-shell px-5 py-5 font-mono text-[11px] uppercase tracking-widest text-cream-200/40 sm:px-8">
          © {new Date().getFullYear()} MockMate
        </p>
      </div>
    </footer>
  );
}
