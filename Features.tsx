import { Link } from 'react-router-dom';
import {
  Mic,
  MessageSquareText,
  BarChart3,
  Target,
  GraduationCap,
  Lightbulb,
  ArrowRight,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { PublicNav, Footer } from '@/components/Navigation';
import { INTERVIEW_TYPES, INTERVIEW_TYPE_DESCRIPTIONS, ACADEMIC_STREAMS } from '@/lib/constants';

const features = [
  { icon: Mic, t: 'Live voice interviews', d: 'Speak your answers out loud. Speech recognition converts your words to text while the interviewer responds with a natural voice — no scripts, no recordings saved without your knowledge.' },
  { icon: MessageSquareText, t: 'Text-based interviews', d: 'Type answers at your own pace. The same AI interviewer generates questions and follow-ups, so practice fits into any schedule.' },
  { icon: Lightbulb, t: 'Contextual follow-ups', d: 'Answers change the conversation. Mention a project and the interviewer digs into it, exactly like a real panel would.' },
  { icon: BarChart3, t: 'Structured evaluation', d: 'Every answer is scored on relevance, correctness, completeness and clarity, with specific feedback per question.' },
  { icon: Target, t: 'Personalised practice plan', d: 'Weak areas become recommendations. Your dashboard tells you exactly what to rehearse next and why.' },
  { icon: GraduationCap, t: 'Every academic stream', d: 'Engineering, commerce, management, arts, science, computer applications — question sets adapt to your background and target role.' },
];

export default function Features() {
  return (
    <div className="min-h-screen bg-cream-100">
      <PublicNav />
      <section className="grid-paper">
        <div className="mx-auto max-w-shell px-5 py-16 sm:px-8 lg:py-24">
          <span className="chip">Features</span>
          <h1 className="mt-5 max-w-2xl font-display text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl text-balance">
            Everything a practice room needs. Nothing it doesn't.
          </h1>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <div
                key={f.t}
                className={`card p-7 transition-all hover:shadow-[6px_6px_0_0_${i % 2 ? '#C8F04B' : '#101410'}]`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-900 text-lime-400">
                  <f.icon size={20} />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-ink-900">{f.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-200">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-ink-900/10 bg-cream-50">
        <div className="mx-auto max-w-shell px-5 py-16 sm:px-8">
          <h2 className="font-display text-3xl font-bold text-ink-900">Interview categories</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {INTERVIEW_TYPES.map((t, i) => (
              <div key={t} className="flex gap-4 rounded-xl border border-ink-900/10 bg-white p-6">
                <span className="font-mono text-sm text-lime-600">0{i + 1}</span>
                <div>
                  <h3 className="font-display text-base font-bold text-ink-900">{t}</h3>
                  <p className="mt-1 text-sm text-ink-200">{INTERVIEW_TYPE_DESCRIPTIONS[t]}</p>
                </div>
              </div>
            ))}
          </div>
          <h2 className="mt-14 font-display text-3xl font-bold text-ink-900">Streams we support</h2>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {ACADEMIC_STREAMS.map((s) => (
              <span key={s} className="chip !bg-white !py-1.5 !text-xs">{s}</span>
            ))}
          </div>
          <div className="mt-14 flex flex-wrap items-center gap-6 rounded-2xl bg-ink-900 p-8">
            <ShieldCheck className="shrink-0 text-lime-400" size={28} />
            <p className="max-w-xl text-sm leading-relaxed text-cream-200">
              Your data stays yours. Interviews and reports are protected with row-level security,
              and your microphone is only active while an interview session is running.
            </p>
            <Link to="/register" className="btn-accent ml-auto">
              Start free <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
