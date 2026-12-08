import { Loader2, Info } from 'lucide-react';

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-ink-50">
      <Loader2 size={28} className="animate-spin" />
      {label ? <p className="font-mono text-xs uppercase tracking-widest">{label}</p> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card mx-auto max-w-md border-signal-red/30 bg-signal-red/5 p-6 text-center">
      <p className="text-sm text-ink-600">{message}</p>
      {onRetry ? (
        <button onClick={onRetry} className="btn-ghost mt-4">
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function RuleEngineBadge() {
  return (
    <span
      title="Interview content is produced by MockMate's built-in rule-based engine."
      className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/15 bg-cream-200 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-ink-200"
    >
      <Info size={11} className="text-lime-600" /> Rule-based engine
    </span>
  );
}

export function DemoBadge({ demo }: { demo: boolean }) {
  if (!demo) return null;
  return <RuleEngineBadge />;
}
