import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Mic,
  MessageSquareText,
  Sparkles,
  GraduationCap,
  TrendingUp,
  CheckCircle2,
  Play,
  FileText,
} from 'lucide-react';
import { PublicNav, Footer } from '@/components/Navigation';
import { CAREER_ROLES, ACADEMIC_STREAMS } from '@/lib/constants';

function StreamMarquee() {
  const items = [...ACADEMIC_STREAMS, ...ACADEMIC_STREAMS];
  return (
    <div className="overflow-hidden border-y border-ink-900/10 bg-cream-50 py-3">
      <div className="flex w-max animate-marquee gap-10 px-5">
        {items.map((s, i) => (
          <span key={i} className="flex items-center gap-2 whitespace-nowrap font-mono text-[11px] uppercase tracking-widest text-ink-50">
            <GraduationCap size={13} className="text-lime-600" /> {s}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-cream-100">
      <PublicNav />

      {/* Hero */}
      <section className="grid-paper relative overflow-hidden">
        <div className="mx-auto grid max-w-shell gap-12 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:pt-24">
          <div className="animate-fade-up">
            <span className="chip">AI mock interviews for college students</span>
            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight text-ink-900 sm:text-6xl lg:text-7xl text-balance">
              Practice smart.
              <br />
              <span className="relative inline-block">
                Interview confidently.
                <span className="absolute -bottom-1 left-0 h-2.5 w-full bg-lime-400/70" />
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-ink-200">
              MockMate is your personal interview room. Speak with an AI interviewer, get asked
              real follow-up questions, and receive a detailed report that shows exactly what to
              improve — for internships, campus placements and your first job.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/register" className="btn-accent !px-8 !py-3.5 text-base">
                Start practising free <ArrowRight size={17} />
              </Link>
              <Link to="/how-it-works" className="btn-ghost">
                See how it works
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-5 font-mono text-[11px] uppercase tracking-widest text-ink-50">
              <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-lime-600" /> Voice + text modes</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-lime-600" /> Every academic stream</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-lime-600" /> Detailed AI reports</span>
            </div>
          </div>

          {/* Mock interview window */}
          <div className="animate-fade-up self-center" style={{ animationDelay: '120ms' }}>
            <div className="rotate-1 rounded-2xl border border-ink-900/15 bg-ink-900 p-5 shadow-[10px_10px_0_0_#C8F04B] transition-transform hover:rotate-0 sm:p-7">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-400 font-display font-bold text-ink-900">R</span>
                  <div>
                    <p className="font-display text-sm font-semibold text-cream-50">Interviewer · Rao</p>
                    <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-lime-400">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute h-2 w-2 animate-pulse-ring rounded-full bg-lime-400" />
                        <span className="h-2 w-2 rounded-full bg-lime-400" />
                      </span>
                      Listening
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-cream-200/60">12:41</span>
              </div>
              <div className="mt-6 space-y-4">
                <div className="rounded-xl rounded-tl-sm bg-ink-600 px-4 py-3 text-sm leading-relaxed text-cream-100">
                  You mentioned a campus fest you organised. What was the trickiest part, and how
                  did you handle it?
                </div>
                <div className="ml-8 rounded-xl rounded-tr-sm bg-lime-400/90 px-4 py-3 text-sm leading-relaxed text-ink-900">
                  I was coordinating between four teams. When the venue fell through two days
                  before, I re-booked the auditorium and re-planned the schedule in one evening.
                </div>
                <div className="rounded-xl rounded-tl-sm bg-ink-600 px-4 py-3 text-sm leading-relaxed text-cream-100">
                  Good structure. Follow-up: what would you change if you had a month instead?
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-cream-200/10 pt-4">
                <span className="font-mono text-[10px] uppercase tracking-widest text-cream-200/50">Question 3 of 6</span>
                <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-cream-200/50">
                  <Mic size={12} className="text-lime-400" /> Mic active
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <StreamMarquee />

      {/* Two modes */}
      <section className="mx-auto max-w-shell px-5 py-20 sm:px-8">
        <h2 className="max-w-xl font-display text-4xl font-bold tracking-tight text-ink-900 text-balance">
          Two ways to rehearse. One professional interviewer.
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="group card relative overflow-hidden p-8 transition-all hover:shadow-[8px_8px_0_0_#101410]">
            <span className="absolute right-0 top-0 rounded-bl-2xl bg-lime-400 px-4 py-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-900">Signature</span>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink-900 text-lime-400">
              <Mic size={22} />
            </span>
            <h3 className="mt-5 font-display text-2xl font-bold text-ink-900">Live Voice Interview</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-200">
              Talk it out. The AI interviewer greets you, speaks each question aloud and listens
              while you answer with your microphone. It hears you, adapts and asks follow-ups —
              just like the real thing.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-ink-200">
              <li className="flex gap-2"><Play size={15} className="mt-0.5 shrink-0 text-lime-600" /> Spoken questions with natural voice</li>
              <li className="flex gap-2"><Play size={15} className="mt-0.5 shrink-0 text-lime-600" /> Your speech converted to text live</li>
              <li className="flex gap-2"><Play size={15} className="mt-0.5 shrink-0 text-lime-600" /> Speaking pace and filler-word insights</li>
            </ul>
          </div>
          <div className="group card p-8 transition-all hover:shadow-[8px_8px_0_0_#C8F04B]">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-cream-300 text-ink-900">
              <MessageSquareText size={22} />
            </span>
            <h3 className="mt-5 font-display text-2xl font-bold text-ink-900">Text-Based Interview</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-200">
              Prefer typing? Answer one question at a time at your own pace. The AI still builds
              follow-ups from your answers, so no two interviews feel the same.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-ink-200">
              <li className="flex gap-2"><FileText size={15} className="mt-0.5 shrink-0 text-lime-600" /> One question at a time, no pressure</li>
              <li className="flex gap-2"><FileText size={15} className="mt-0.5 shrink-0 text-lime-600" /> Contextual follow-up questions</li>
              <li className="flex gap-2"><FileText size={15} className="mt-0.5 shrink-0 text-lime-600" /> Same detailed feedback as voice mode</li>
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-ink-900 py-20 text-cream-100">
        <div className="mx-auto max-w-shell px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="max-w-lg font-display text-4xl font-bold tracking-tight text-cream-50 text-balance">
              From nervous to prepared in three steps.
            </h2>
            <Link to="/register" className="btn-accent">
              Create free account <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              {
                n: '01',
                t: 'Tell us about you',
                d: 'Your college, stream, course and dream role. Questions are shaped around your background — commerce, arts, science, engineering or anything else.',
              },
              {
                n: '02',
                t: 'Sit a real interview',
                d: 'Choose your role, category, difficulty and mode. The AI interviewer asks, listens, follows up and adapts — one question at a time.',
              },
              {
                n: '03',
                t: 'Get your report',
                d: 'Scores for relevance, correctness, completeness and clarity, question-by-question feedback, strengths, weaknesses and what to practise next.',
              },
            ].map((s) => (
              <div key={s.n} className="border-t-2 border-lime-400 pt-6">
                <p className="font-mono text-sm tracking-widest text-lime-400">{s.n}</p>
                <h3 className="mt-3 font-display text-xl font-bold text-cream-50">{s.t}</h3>
                <p className="mt-3 text-sm leading-relaxed text-cream-200/70">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="mx-auto max-w-shell px-5 py-20 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <span className="chip">Built for every stream</span>
            <h2 className="mt-5 font-display text-4xl font-bold tracking-tight text-ink-900 text-balance">
              Questions that match your career, not a template.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-200">
              A tax assistant interview is not a software developer interview. MockMate generates
              questions from your academic stream, course, skills and target role — and evaluates
              you against what actually matters for that job.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Object.entries(CAREER_ROLES).slice(0, 6).map(([stream, roles]) => (
              <div key={stream} className="card p-5">
                <p className="font-mono text-[10px] uppercase tracking-widest text-ink-50">{stream}</p>
                <ul className="mt-3 space-y-1.5">
                  {roles.slice(0, 4).map((r) => (
                    <li key={r} className="flex items-center gap-2 text-sm font-medium text-ink-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-lime-500" /> {r}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features strip */}
      <section className="border-y border-ink-900/10 bg-cream-50 py-16">
        <div className="mx-auto grid max-w-shell gap-8 px-5 sm:px-8 md:grid-cols-3">
          {[
            { icon: Sparkles, t: 'AI that follows up', d: 'Not a question bank. The interviewer reacts to your last answer and digs deeper where a real interviewer would.' },
            { icon: TrendingUp, t: 'Progress you can see', d: 'Every session is scored and stored, so your dashboard shows real improvement over weeks of practice.' },
            { icon: GraduationCap, t: 'Made for students', d: 'From first-year to final-year, from B.Com to B.Tech to BA — built around campus placements and first internships.' },
          ].map((f) => (
            <div key={f.t} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-lime-400 text-ink-900">
                <f.icon size={18} />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold text-ink-900">{f.t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-200">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-shell px-5 py-24 text-center sm:px-8">
        <h2 className="mx-auto max-w-2xl font-display text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl text-balance">
          Your next interview starts with a practice one.
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm text-ink-200">
          Free to start. Set up in two minutes. Your first AI interviewer is waiting.
        </p>
        <Link to="/register" className="btn-accent mt-8 !px-10 !py-4 text-base">
          Start practising free <ArrowRight size={18} />
        </Link>
      </section>

      <Footer />
    </div>
  );
}
