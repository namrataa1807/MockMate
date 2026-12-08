import { Link } from 'react-router-dom';
import {
  UserRoundCheck,
  SlidersHorizontal,
  Mic,
  MessageSquareText,
  ClipboardList,
  TrendingUp,
  ArrowRight,
  Clock,
  WifiOff,
} from 'lucide-react';
import { PublicNav, Footer } from '@/components/Navigation';

const steps = [
  {
    icon: UserRoundCheck,
    t: '1. Create your profile',
    d: 'Sign up with your email and complete a short onboarding: name, college, academic stream, course, year, skills and career interests. This is what makes your interviews personal.',
  },
  {
    icon: SlidersHorizontal,
    t: '2. Configure the interview',
    d: 'Pick a target role, category (HR, Technical, Behavioral or Domain-Specific), difficulty and duration. Choose voice or text mode.',
  },
  {
    icon: Mic,
    t: '3a. Voice mode',
    d: 'Allow microphone access when prompted. The interviewer greets you and speaks each question. Press the mic, answer aloud, and your speech is converted to text in real time.',
  },
  {
    icon: MessageSquareText,
    t: '3b. Text mode',
    d: 'Each question appears one at a time. Type your answer, submit, and the interviewer acknowledges it and follows up before moving on.',
  },
  {
    icon: ClipboardList,
    t: '4. Get evaluated',
    d: 'When you finish, every answer is scored on relevance, correctness, completeness and clarity. Voice sessions also show pace, filler-word and structure insights when they can be measured reliably.',
  },
  {
    icon: TrendingUp,
    t: '5. Practise what matters',
    d: 'Your dashboard tracks scores over time and turns repeated weak areas into concrete practice recommendations.',
  },
];

const faqs = [
  {
    q: 'Which browsers support voice mode?',
    a: 'Voice interviews use the browser\u2019s built-in speech recognition and text-to-speech, which work best in Chrome, Edge and Safari. If your browser does not support them, MockMate automatically offers the full text-based interview instead.',
  },
  {
    q: 'Is my microphone always on?',
    a: 'No. The microphone is only active while you press the mic control inside a live interview. Nothing is recorded or stored permanently — only your converted text answers are saved so they can be evaluated.',
  },
  {
    q: 'Does it work for non-engineering students?',
    a: 'Absolutely. Question generation uses your academic stream, course and specialization, so a Commerce student targeting Banking gets a completely different interview from a Computer Science student targeting Software Development.',
  },
  {
    q: 'Does MockMate guarantee a placement?',
    a: 'No. MockMate is a practice tool. It evaluates the interview answers you give and suggests what to improve — it does not measure personality or guarantee placement outcomes.',
  },
  {
    q: 'What happens if the AI service is unavailable?',
    a: 'MockMate clearly labels demo-mode content and never pretends live AI is active. If a request fails mid-interview, you can retry the turn or finish with what you have.',
  },
];

export default function HowItWorks() {
  return (
    <div className="min-h-screen bg-cream-100">
      <PublicNav />
      <section className="grid-paper">
        <div className="mx-auto max-w-shell px-5 py-16 sm:px-8 lg:py-24">
          <span className="chip">How it works</span>
          <h1 className="mt-5 max-w-2xl font-display text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl text-balance">
            A practice loop that actually makes you better.
          </h1>
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {steps.map((s) => (
              <div key={s.t} className="card p-7 transition-all hover:shadow-[6px_6px_0_0_#101410]">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime-400 text-ink-900">
                  <s.icon size={20} />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-ink-900">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-200">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-ink-900/10 bg-cream-50">
        <div className="mx-auto max-w-shell px-5 py-16 sm:px-8">
          <h2 className="font-display text-3xl font-bold text-ink-900">Good to know</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {faqs.map((f) => (
              <div key={f.q} className="rounded-xl border border-ink-900/10 bg-white p-6">
                <h3 className="font-display text-base font-bold text-ink-900">{f.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-200">{f.a}</p>
              </div>
            ))}
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2">
            <div className="flex items-start gap-4 rounded-xl border border-ink-900/10 bg-white p-6">
              <Clock className="mt-0.5 shrink-0 text-lime-600" size={20} />
              <p className="text-sm text-ink-200">
                Interviews run 10 to 30 minutes. You choose the length and can end early at any
                time — you still get a full report on everything answered.
              </p>
            </div>
            <div className="flex items-start gap-4 rounded-xl border border-ink-900/10 bg-white p-6">
              <WifiOff className="mt-0.5 shrink-0 text-lime-600" size={20} />
              <p className="text-sm text-ink-200">
                If speech recognition drops or the network hiccups, MockMate tells you clearly and
                lets you retry the turn — your progress is saved as you go.
              </p>
            </div>
          </div>
          <div className="mt-14 text-center">
            <Link to="/register" className="btn-accent !px-10 !py-4 text-base">
              Start practising free <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
