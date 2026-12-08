import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { callAI } from '@/lib/api';
import type {
  AIQuestionsResponse,
  AINextTurnResponse,
  AIAnswerEval,
  AIEvaluateResponse,
  AIRecommendationsResponse,
  ConversationTurn,
  InterviewMode,
  InterviewType,
  Difficulty,
} from '@/lib/types';

export type SetupConfig = {
  job_role: string;
  interview_type: InterviewType;
  difficulty: Difficulty;
  duration_minutes: number;
  interview_mode: InterviewMode;
};

export type FinishResult = {
  interviewId: string;
  demo: boolean;
};

type Phase = 'loading' | 'welcome' | 'asking' | 'listening' | 'evaluating' | 'error';

export type ResumePayload = {
  interviewId: string;
  config: SetupConfig;
  questions: string[];
  questionIds: string[];
  turns: ConversationTurn[];
  asked: string[];
};

export function useInterview(config: SetupConfig, resume?: ResumePayload | null) {
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState<string | null>(null);
  const [demo, setDemo] = useState(false);
  const [interviewId, setInterviewId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [questionIds, setQuestionIds] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [pendingFollowUp, setPendingFollowUp] = useState<string | null>(null);
  const [turnError, setTurnError] = useState<string | null>(null);
  const [savingTurn, setSavingTurn] = useState(false);

  const configRef = useRef(config);
  configRef.current = config;

  const askedRef = useRef<string[]>([]);

  // Create interview row + generate questions, or restore an unfinished interview
  useEffect(() => {
    if (resume) {
      setInterviewId(resume.interviewId);
      setQuestions(resume.questions);
      setQuestionIds(resume.questionIds);
      setTurns(resume.turns);
      askedRef.current = resume.asked;
      setCurrent(Math.min(resume.turns.length, resume.questions.length - 1));
      setDemo(false);
      setPhase('welcome');
      return;
    }
    let cancelled = false;
    (async () => {
      setPhase('loading');
      setError(null);
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid) {
        setError('Your session expired. Please log in again.');
        setPhase('error');
        return;
      }
      const { data: interview, error: iErr } = await supabase
        .from('interviews')
        .insert({
          job_role: configRef.current.job_role,
          interview_type: configRef.current.interview_type,
          difficulty: configRef.current.difficulty,
          interview_mode: configRef.current.interview_mode,
          status: 'in_progress',
        })
        .select()
        .single();
      if (iErr || !interview) {
        setError('We could not start the interview. Please try again.');
        setPhase('error');
        return;
      }
      if (cancelled) return;
      setInterviewId(interview.id);

      let generated: string[] = [];
      try {
        const res = await callAI<AIQuestionsResponse>({
          action: 'generate_questions',
          job_role: configRef.current.job_role,
          interview_type: configRef.current.interview_type,
          difficulty: configRef.current.difficulty,
          count: Math.max(4, Math.min(8, Math.round(configRef.current.duration_minutes / 3))),
          avoid: askedRef.current.slice(-20),
        });
        if (cancelled) return;
        generated = res.questions ?? [];
        setDemo(Boolean(res.demo));
      } catch {
        if (cancelled) return;
        setError('We could not reach the AI service. Check your connection and try again.');
        setPhase('error');
        return;
      }

      if (!generated.length) {
        setError('No questions were generated. Please try again.');
        setPhase('error');
        return;
      }

      // persist questions
      const rows = generated.map((q, i) => ({
        interview_id: interview.id,
        question_text: q,
        question_type: i === 0 ? 'warm_up' : configRef.current.interview_type,
        question_order: i,
      }));
      const { data: qRows, error: qErr } = await supabase.from('interview_questions').insert(rows).select();
      if (qErr || !qRows) {
        setError('We could not save the interview questions. Please try again.');
        setPhase('error');
        return;
      }
      if (cancelled) return;
      askedRef.current = generated;
      setQuestions(generated);
      setQuestionIds(qRows.sort((a, b) => a.question_order - b.question_order).map((q) => q.id));
      setPhase('welcome');
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume?.interviewId]);

  const submitAnswer = useCallback(
    async (answer: string, seconds?: number): Promise<{ followUp: string | null; isLast: boolean } | null> => {
      if (!interviewId || phase === 'evaluating' || savingTurn) return null;
      const trimmed = answer.trim();
      if (!trimmed) {
        setTurnError('Your answer came through empty. Please say or type it again.');
        return null;
      }
      setTurnError(null);
      setSavingTurn(true);

      const question = pendingFollowUp ?? questions[current];
      const isFollowUp = Boolean(pendingFollowUp);

      const { data: qRow, error: qErr } = await supabase
        .from('interview_questions')
        .insert({
          interview_id: interviewId,
          question_text: question,
          question_type: isFollowUp ? 'follow_up' : 'primary',
          question_order: turns.length,
        })
        .select()
        .single();
      if (qErr || !qRow) {
        setTurnError('We could not save your answer. Please try submitting again.');
        setSavingTurn(false);
        return null;
      }

      const { error: aErr } = await supabase.from('interview_answers').insert({
        interview_id: interviewId,
        question_id: qRow.id,
        answer_text: trimmed,
        word_count: trimmed.split(/\s+/).filter(Boolean).length,
        duration_seconds: seconds ?? null,
      });
      if (aErr) {
        setTurnError('We could not save your answer. Please try submitting again.');
        setSavingTurn(false);
        return null;
      }

      setTurns((t) => [...t, { question, answer: trimmed, questionId: qRow.id }]);
      setPendingFollowUp(null);

      const isLastBase = current >= questions.length - 1;
      try {
        const res = await callAI<AINextTurnResponse>({
          action: 'next_turn',
          job_role: configRef.current.job_role,
          interview_type: configRef.current.interview_type,
          question,
          answer: trimmed,
          is_last: isLastBase,
          history: [...turns, { question, answer: trimmed }].slice(-6).map((t) => ({ question: t.question, answer: t.answer })),
          asked: askedRef.current,
        });
        setDemo((d) => d || res.demo);
        const followUp = res.follow_up?.trim() || null;
        if (followUp && !isLastBase) {
          setPendingFollowUp(followUp);
          askedRef.current.push(followUp);
          setSavingTurn(false);
          return { followUp, isLast: false };
        }
        setSavingTurn(false);
        return { followUp: null, isLast: true };
      } catch {
        setTurnError('Network hiccup while reaching the interviewer. Your answer is saved — retry to continue.');
        setSavingTurn(false);
        return null;
      }
    },
    [interviewId, phase, savingTurn, pendingFollowUp, questions, current, turns],
  );

  const advance = useCallback(() => {
    setPendingFollowUp(null);
    setCurrent((c) => Math.min(c + 1, questions.length - 1));
  }, [questions.length]);

  const hasFollowUp = pendingFollowUp !== null;

  const finish = useCallback(async (): Promise<FinishResult | null> => {
    if (!interviewId) return null;
    setPhase('evaluating');
    const items = turns.map((t) => ({ question: t.question, answer: t.answer }));
    if (!items.length) {
      setError('There are no answers to evaluate. Answer at least one question before finishing.');
      setPhase('error');
      return null;
    }
    try {
      const res = await callAI<AIEvaluateResponse>({
        action: 'evaluate',
        job_role: configRef.current.job_role,
        interview_type: configRef.current.interview_type,
        interview_mode: configRef.current.interview_mode,
        items,
      });
      setDemo(Boolean(res.demo));

      // Persist per-answer scores
      const answerRows = turns.map((t, i) => ({
        interview_id: interviewId,
        question_id: t.questionId,
        answer_text: t.answer,
        relevance_score: res.answers[i]?.relevance ?? null,
        correctness_score: res.answers[i]?.correctness ?? null,
        completeness_score: res.answers[i]?.completeness ?? null,
        clarity_score: res.answers[i]?.clarity ?? null,
        feedback: res.answers[i]?.feedback ?? null,
      }));
      // answers were already inserted during the interview; update them by (interview, question)
      for (const row of answerRows) {
        await supabase
          .from('interview_answers')
          .update({
            relevance_score: row.relevance_score,
            correctness_score: row.correctness_score,
            completeness_score: row.completeness_score,
            clarity_score: row.clarity_score,
            feedback: row.feedback,
          })
          .eq('interview_id', row.interview_id)
          .eq('question_id', row.question_id);
      }

      const now = new Date().toISOString();
      await supabase
        .from('interviews')
        .update({ status: 'completed', overall_score: res.report.overall_score, completed_at: now })
        .eq('id', interviewId);

      const { data: reportRow } = await supabase
        .from('performance_reports')
        .insert({
          interview_id: interviewId,
          overall_score: res.report.overall_score,
          strengths: res.report.strengths,
          weaknesses: res.report.weaknesses,
          recommendations: res.report.recommendations,
          topics_to_practice: res.report.topics_to_practice,
          voice_metrics: configRef.current.interview_mode === 'voice' ? res.report.voice_metrics : null,
          demo: Boolean(res.demo),
        })
        .select()
        .single();

      // Refresh practice recommendations (best-effort)
      try {
        const dimScores: Record<string, number[]> = {};
        for (const a of res.answers) {
          for (const [key, val] of Object.entries(a)) {
            if (key.endsWith('_score') && typeof val === 'number') {
              (dimScores[key] ??= []).push(val);
            }
          }
        }
        const weak = Object.entries(dimScores)
          .map(([k, vals]) => ({ k, avg: vals.reduce((x, y) => x + y, 0) / vals.length }))
          .filter((d) => d.avg < 70)
          .sort((a, b) => a.avg - b.avg)
          .slice(0, 2)
          .map((d) => d.k.replace('_score', ''));
        const { data: existingRecs } = await supabase
          .from('practice_recommendations')
          .select('topic')
          .eq('status', 'open');
        const existingTopics = new Set((existingRecs ?? []).map((r) => r.topic));
        const recRes = await callAI<AIRecommendationsResponse>({
          action: 'recommendations',
          weak_areas: weak,
          avg_score: res.report.overall_score,
          recent_roles: [configRef.current.job_role],
          avoid_topics: Array.from(existingTopics),
        });
        const newRecs = (recRes.recommendations ?? [])
          .filter((r) => r?.topic && !existingTopics.has(r.topic))
          .slice(0, 4)
          .map((r) => ({
            topic: r.topic,
            reason: r.reason,
            priority: (['high', 'medium', 'low'].includes(r.priority) ? r.priority : 'medium') as 'high' | 'medium' | 'low',
          }));
        if (newRecs.length) {
          await supabase.from('practice_recommendations').insert(newRecs);
        }
      } catch {
        // recommendations are best-effort; report page still works
      }

      return { interviewId, demo: Boolean(res.demo) && !!reportRow };
    } catch {
      setError('We could not finish the evaluation. Your answers are saved — try finishing again.');
      setPhase('error');
      return null;
    }
  }, [interviewId, turns]);

  return {
    phase,
    setPhase,
    error,
    turnError,
    setTurnError,
    demo,
    interviewId,
    questions,
    questionIds,
    current,
    turns,
    pendingFollowUp,
    hasFollowUp,
    savingTurn,
    submitAnswer,
    advance,
    finish,
  };
}
