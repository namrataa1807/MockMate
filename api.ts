import type { ConversationTurn } from './types';
import { supabase } from './supabase';

export async function callAI<T>(body: Record<string, unknown>): Promise<T> {
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-interview`;
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('You need to be signed in for this.');

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.error) message = err.error;
    } catch {
      // keep default message
    }
    throw new Error(message);
  }

  const data = await res.json();
  if (!data || typeof data !== 'object') throw new Error('Unexpected response from the AI service.');
  return data as T;
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function countFillerWords(text: string): number {
  const fillers = /\b(um|uh|like|you know|basically|actually|literally|sort of|kind of|i mean|so yeah)\b/gi;
  return (text.match(fillers) ?? []).length;
}

export function estimateWpm(text: string, seconds: number): number {
  if (seconds <= 0) return 0;
  return Math.round((wordCount(text) / seconds) * 60);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function scoreColor(score: number): string {
  if (score >= 75) return 'text-signal-green';
  if (score >= 50) return 'text-signal-amber';
  return 'text-signal-red';
}

export function buildVoiceMetrics(turns: ConversationTurn[], durations: number[]) {
  const totalWords = turns.reduce((acc, t) => acc + wordCount(t.answer), 0);
  const totalSeconds = durations.reduce((acc, d) => acc + d, 0);
  const fillers = turns.reduce((acc, t) => acc + countFillerWords(t.answer), 0);
  const avgWords = turns.length ? Math.round(totalWords / turns.length) : 0;
  const structured = turns.filter((t) => {
    const sentences = t.answer.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
    return sentences >= 3 && wordCount(t.answer) >= 40;
  }).length;
  return {
    pace: totalSeconds > 0 ? `~${estimateWpm(turns.map((t) => t.answer).join(' '), totalSeconds)} wpm` : '—',
    filler_word_count: fillers,
    structure: turns.length ? Math.round((structured / turns.length) * 100) : 0,
    avg_words_per_answer: avgWords,
  };
}
