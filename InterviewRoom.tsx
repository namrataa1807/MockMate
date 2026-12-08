import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useLocation, useNavigate, Link as RouterLink, Link } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  StopCircle,
  Send,
  Timer,
  CircleAlert,
  RotateCcw,
  Flag,
  Radio,
  RotateCw as Replay,
} from 'lucide-react';
import { Spinner, DemoBadge } from '@/components/States';
import { useAuth } from '@/lib/auth';
import { useInterview, type SetupConfig, type ResumePayload } from '@/lib/useInterview';
import { buildVoiceMetrics, formatDuration, wordCount } from '@/lib/api';
import {
  getSpeechRecognition,
  speechRecognitionSupported,
  speechSynthesisSupported,
  speak,
  stopSpeaking,
  type SpeechRecognitionLike,
  type SpeechRecognitionEventLike,
} from '@/lib/speech';

const INTERVIEWER = { name: 'Rao', role: 'AI Interviewer' };

function Clock({ minutes }: { minutes: number }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const remaining = Math.max(0, minutes * 60 - elapsed);
  const low = remaining <= 60;
  return (
    <span className={`flex items-center gap-1.5 font-mono text-sm ${low ? 'text-signal-red' : 'text-cream-200'}`}>
      <Timer size={14} /> {formatDuration(remaining)}
    </span>
  );
}

function TranscriptPanel({ turns, liveText }: { turns: { question: string; answer: string }[]; liveText?: string }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns.length, liveText]);
  return (
    <div className="mt-4 max-h-64 space-y-3 overflow-y-auto rounded-xl bg-cream-100 p-4 text-sm">
      {turns.map((t, i) => (
        <div key={i} className="space-y-1.5">
          <p className="font-display font-semibold text-ink-900">Q: {t.question}</p>
          <p className="rounded-lg bg-white px-3 py-2 leading-relaxed text-ink-200">A: {t.answer}</p>
        </div>
      ))}
      {liveText ? <p className="rounded-lg bg-lime-50 px-3 py-2 italic leading-relaxed text-ink-200">A: {liveText}…</p> : null}
      <div ref={endRef} />
    </div>
  );
}

export default function InterviewRoom() {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const baseConfig = useMemo(() => {
    const s = location.state as Partial<SetupConfig> | null;
    return {
      job_role: s?.job_role || 'Software Developer',
      interview_type: s?.interview_type || 'HR Interview',
      difficulty: s?.difficulty || 'Beginner',
      duration_minutes: s?.duration_minutes || 15,
      interview_mode: s?.interview_mode || 'text',
    } as SetupConfig;
  }, [location.state]);

  // Resuming an unfinished interview: config comes from the stored interview row
  const resumePayload = useMemo<ResumePayload | null>(() => {
    const s = location.state as (Partial<SetupConfig> & { resume?: ResumePayload }) | null;
    return s?.resume ?? null;
  }, [location.state]);
  const config = resumePayload
    ? ({ ...baseConfig, ...resumePayload.config } as SetupConfig)
    : baseConfig;

  const iv = useInterview(config, resumePayload);
  const voice = config.interview_mode === 'voice';
  const [answer, setAnswer] = useState('');
  const [micOn, setMicOn] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [micDenied, setMicDenied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [answerSeconds, setAnswerSeconds] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTextRef = useRef('');

  const supportedVoice = speechRecognitionSupported() && speechSynthesisSupported();
  const currentQuestion = iv.pendingFollowUp ?? iv.questions[iv.current] ?? '';
  const answered = iv.turns.length;
  const expected = Math.max(iv.questions.length, answered);
  const firstName = (profile?.full_name ?? 'there').split(' ')[0];
  const resumed = Boolean(resumePayload);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setMicOn(false);
  }, []);

  // Voice: greet + speak question when a new question is ready
  useEffect(() => {
    if (!voice || voiceMuted) return;
    if (iv.phase === 'welcome' && iv.questions.length) {
      const greeting = resumed
        ? `Welcome back, ${firstName}. Let us continue where we left off.`
        : `Hello ${firstName}, and welcome. I am Rao, and I will be conducting your ${config.interview_type.toLowerCase()} for the ${config.job_role} position today. Let us begin.`;
      const q = resumed
        ? iv.questions[iv.current] ?? iv.questions[0]
        : iv.questions[0];
      stopSpeaking();
      const cancel = speak(`${greeting} ${q}`, {
        onStart: () => setSpeaking(true),
        onEnd: () => {
          setSpeaking(false);
          iv.setPhase('asking');
        },
      });
      return cancel ?? undefined;
    }
    // when returning to asking phase with a new pending question, speak it
    if (iv.phase === 'asking' && currentQuestion && answered === 0 && iv.questions[iv.current] && !iv.pendingFollowUp && iv.current > 0) {
      const cancel = speak(iv.questions[iv.current], { onStart: () => setSpeaking(true), onEnd: () => setSpeaking(false) });
      return cancel ?? undefined;
    }
    if (iv.phase === 'asking' && iv.pendingFollowUp) {
      const cancel = speak(iv.pendingFollowUp, { onStart: () => setSpeaking(true), onEnd: () => setSpeaking(false) });
      return cancel ?? undefined;
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iv.phase, iv.current, iv.pendingFollowUp, iv.questions.length]);

  useEffect(() => () => stopSpeaking(), []);

  const replayQuestion = () => {
    if (!voice || !currentQuestion) return;
    stopSpeaking();
    speak(currentQuestion, { onStart: () => setSpeaking(true), onEnd: () => setSpeaking(false) });
  };

  const startListening = () => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) return;
    stopSpeaking();
    setLiveTranscript('');
    finalTextRef.current = '';
    setAnswerSeconds(0);
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) finalTextRef.current += r[0].transcript + ' ';
        else interim += r[0].transcript;
      }
      setLiveTranscript((finalTextRef.current + interim).trim());
    };
    rec.onerror = (event) => {
      const errType = (event as Event & { error?: string }).error;
      if (errType === 'not-allowed' || errType === 'service-not-allowed') {
        setMicDenied(true);
        iv.setTurnError('Microphone access was denied. Enable it in your browser settings, or continue in text mode.');
      } else if (errType !== 'aborted' && errType !== 'no-speech') {
        iv.setTurnError('Speech recognition failed. Press the mic to try again, or type your answer instead.');
      }
      setMicOn(false);
    };
    rec.onend = () => setMicOn(false);
    recognitionRef.current = rec;
    try {
      rec.start();
      setMicOn(true);
      setMicDenied(false);
    } catch {
      iv.setTurnError('We could not start the microphone. Please try again.');
    }
  };

  const submitSpoken = async () => {
    const text = (finalTextRef.current || liveTranscript).trim();
    stopListening();
    if (!text) {
      iv.setTurnError('We did not hear anything. Press the mic and speak again.');
      return;
    }
    const res = await iv.submitAnswer(text, answerSeconds);
    setLiveTranscript('');
    if (res?.followUp) {
      stopSpeaking();
      speak(res.followUp, { onStart: () => setSpeaking(true), onEnd: () => setSpeaking(false) });
    }
  };

  const submitTyped = async () => {
    const res = await iv.submitAnswer(answer);
    if (res) setAnswer('');
  };

  const handleFinish = async () => {
    setFinishing(true);
    stopListening();
    stopSpeaking();
    const result = await iv.finish();
    if (result) navigate(`/app/report/${result.interviewId}`, { replace: true, state: { demo: result.demo } });
    else setFinishing(false);
  };

  // ---------------------------------------------------------------- loading / error / evaluating
  if (iv.phase === 'loading') return <Spinner label="Setting up the interview room" />;

  if (iv.phase === 'error') {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <CircleAlert className="mx-auto text-signal-red" size={36} />
        <h1 className="mt-4 font-display text-2xl font-bold text-ink-900">Interview room problem</h1>
        <p className="mt-2 text-sm text-ink-200">{iv.error}</p>
        <div className="mt-6 flex justify-center gap-3">
          <RouterLink to="/app/setup" className="btn-ghost"><RotateCcw size={15} /> Back to setup</RouterLink>
          <button onClick={() => window.location.reload()} className="btn-accent">Retry</button>
        </div>
      </div>
    );
  }

  if (iv.phase === 'evaluating' || finishing) {
    return <Spinner label="Evaluating your interview and preparing your report" />;
  }

  const canFinish = answered > 0;

  return (
    <div className="mx-auto max-w-4xl">
      {/* Room header */}
      <div className="rounded-2xl bg-ink-900 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className={`relative flex h-14 w-14 items-center justify-center rounded-full font-display text-xl font-bold text-ink-900 ${speaking ? 'bg-lime-400' : 'bg-cream-300'}`}>
              R
              {speaking ? <span className="absolute inset-0 animate-pulse-ring rounded-full bg-lime-400" /> : null}
            </span>
            <div>
              <p className="font-display text-lg font-bold text-cream-50">{INTERVIEWER.name}</p>
              <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-cream-200/60">
                {INTERVIEWER.role}
                {speaking ? (
                  <span className="flex items-center gap-1 text-lime-400"><Volume2 size={12} /> Speaking</span>
                ) : micOn ? (
                  <span className="flex items-center gap-1 text-lime-400"><Radio size={12} /> Listening</span>
                ) : (
                  <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-cream-200/50" /> Ready</span>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Clock minutes={config.duration_minutes} />
            <div className="text-right">
              <p className="font-mono text-[10px] uppercase tracking-widest text-cream-200/50">Progress</p>
              <p className="font-display text-sm font-bold text-cream-50">{answered} answered · {Math.max(0, iv.questions.length - answered)} to go</p>
            </div>
          </div>
        </div>
        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-cream-200/15">
          <div className="h-full rounded-full bg-lime-400 transition-all duration-500" style={{ width: `${expected ? Math.min(100, (answered / expected) * 100) : 0}%` }} />
        </div>
      </div>

      {/* Status notices */}
      <div className="mt-5 space-y-3">
        {iv.demo ? <DemoBadge demo /> : null}
        {voice && !supportedVoice ? (
          <p className="flex items-start gap-2 rounded-xl border border-signal-amber/40 bg-signal-amber/10 px-4 py-3 text-sm text-ink-600">
            <MicOff size={16} className="mt-0.5 shrink-0 text-signal-amber" />
            Your browser does not fully support voice interviews. You can use the text boxes below — or switch to Chrome, Edge or Safari for the full voice experience.
          </p>
        ) : null}
        {voice && micDenied ? (
          <p className="flex items-start gap-2 rounded-xl border border-signal-red/30 bg-signal-red/10 px-4 py-3 text-sm text-signal-red">
            <MicOff size={16} className="mt-0.5 shrink-0" />
            Microphone blocked. Allow it in your browser's address bar settings, then press the mic again.
          </p>
        ) : null}
        {iv.turnError ? (
          <p className="flex items-start gap-2 rounded-xl border border-signal-red/30 bg-signal-red/10 px-4 py-3 text-sm text-signal-red">
            <CircleAlert size={16} className="mt-0.5 shrink-0" />
            <span>{iv.turnError}</span>
            <button onClick={() => iv.setTurnError(null)} className="ml-auto shrink-0 underline">Dismiss</button>
          </p>
        ) : null}
      </div>

      {/* Question card */}
      <div className="card mt-5 p-6 sm:p-8">
        <p className="font-mono text-[10px] uppercase tracking-widest text-ink-50">
          {iv.pendingFollowUp ? 'Follow-up question' : `Question ${Math.min(iv.current + 1, iv.questions.length)} of ${iv.questions.length}`}
        </p>
        <p className="mt-3 font-display text-xl font-bold leading-snug text-ink-900 sm:text-2xl">{currentQuestion}</p>

        {/* TEXT MODE */}
        {!voice ? (
          <div className="mt-6">
            <label htmlFor="answer" className="field-label">Your answer</label>
            <textarea
              id="answer"
              rows={6}
              className="field-input"
              placeholder="Type your answer as you would say it in the real interview…"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={iv.savingTurn}
            />
            <div className="mt-3 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-widest text-ink-50">
                {wordCount(answer)} words {wordCount(answer) > 0 && wordCount(answer) < 20 ? '· aim for 60+' : ''}
              </span>
              <div className="flex gap-3">
                {canFinish ? (
                  <button onClick={handleFinish} disabled={iv.savingTurn} className="btn-ghost !text-signal-red">
                    <Flag size={15} /> Finish & get report
                  </button>
                ) : null}
                <button onClick={submitTyped} disabled={iv.savingTurn || !answer.trim()} className="btn-primary">
                  <Send size={15} /> {iv.pendingFollowUp ? 'Send follow-up answer' : 'Submit answer'}
                </button>
              </div>
            </div>
            {iv.savingTurn ? <p className="mt-3 font-mono text-xs text-ink-50">Interviewer is thinking…</p> : null}
          </div>
        ) : (
          /* VOICE MODE */
          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-4">
              {micOn ? (
                <button
                  onClick={submitSpoken}
                  disabled={iv.savingTurn}
                  className="btn-accent !px-7 !py-3.5"
                >
                  <StopCircle size={19} /> Stop & submit answer
                </button>
              ) : (
                <button
                  onClick={startListening}
                  disabled={!supportedVoice || iv.savingTurn || speaking}
                  className="btn-primary !px-7 !py-3.5"
                >
                  <Mic size={19} /> {iv.savingTurn ? 'Interviewer is responding…' : speaking ? 'Listen to the question first' : 'Start answering'}
                </button>
              )}
              {canFinish ? (
                <button onClick={handleFinish} disabled={iv.savingTurn} className="btn-ghost !text-signal-red">
                  <Flag size={15} /> End interview
                </button>
              ) : null}
              <button
                onClick={replayQuestion}
                disabled={!supportedVoice || speaking || iv.savingTurn}
                className="btn-ghost !px-3.5"
                aria-label="Replay question"
                title="Replay question"
              >
                <Replay size={16} />
              </button>
              <button
                onClick={() => {
                  const next = !voiceMuted;
                  setVoiceMuted(next);
                  if (next) stopSpeaking();
                }}
                disabled={!supportedVoice}
                className="btn-ghost !px-3.5"
                aria-label={voiceMuted ? 'Unmute interviewer voice' : 'Mute interviewer voice'}
                title={voiceMuted ? 'Interviewer voice muted' : 'Mute interviewer voice'}
              >
                {voiceMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
            </div>
            <p className="mt-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-ink-50">
              {micOn ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="absolute h-2 w-2 animate-pulse-ring rounded-full bg-signal-red" />
                    <span className="h-2 w-2 rounded-full bg-signal-red" />
                  </span>
                  Microphone active — speak naturally, then press stop
                </>
              ) : (
                'Microphone off'
              )}
            </p>
            {liveTranscript ? (
              <div className="mt-4 rounded-xl border border-lime-500/40 bg-lime-50 p-4">
                <p className="font-mono text-[10px] uppercase tracking-widest text-lime-600">Live transcript</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{liveTranscript}</p>
              </div>
            ) : null}
            {iv.savingTurn ? <p className="mt-3 font-mono text-xs text-ink-50">Interviewer is thinking…</p> : null}
          </div>
        )}
      </div>

      {/* Transcript */}
      {iv.turns.length ? (
        <div className="card mt-5 p-6">
          <h2 className="font-display text-base font-bold text-ink-900">Conversation so far</h2>
          <TranscriptPanel turns={iv.turns} liveText={micOn ? liveTranscript : undefined} />
        </div>
      ) : null}

      <div className="mt-6 text-center">
        <Link to="/app/dashboard" className="font-mono text-[11px] uppercase tracking-widest text-ink-50 hover:text-ink-900">
          Leave interview (answers so far are saved)
        </Link>
      </div>
    </div>
  );
}
