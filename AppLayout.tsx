import { type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AppNav } from '@/components/Navigation';
import { Spinner } from '@/components/States';
import { useAuth } from '@/lib/auth';

export function AppLayout({ children }: { children?: ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-100">
        <Spinner label="Loading your room" />
      </div>
    );
  }
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="min-h-screen bg-cream-100">
      <AppNav />
      <main className="mx-auto max-w-shell px-5 py-8 sm:px-8">{children ?? <Outlet />}</main>
    </div>
  );
}

export function RequireOnboarding({ children }: { children: ReactNode }) {
  const { profile, loading } = useAuth();
  if (loading) return <Spinner label="Loading" />;
  if (profile && !profile.onboarded) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

export function PageHeading({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">{title}</h1>
        {sub ? <p className="mt-1.5 text-sm text-ink-200">{sub}</p> : null}
      </div>
      {action}
    </div>
  );
}
