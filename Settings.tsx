import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Volume2, ShieldCheck, Trash2 } from 'lucide-react';
import { PageHeading } from './AppLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { speechRecognitionSupported, speechSynthesisSupported } from '@/lib/speech';
import Modal from '@/components/Modal';

export default function Settings() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [speakingEnabled, setSpeakingEnabled] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [voiceSupported, setVoiceSupported] = useState<boolean | null>(null);

  useEffect(() => {
    setVoiceSupported(speechRecognitionSupported() && speechSynthesisSupported());
  }, []);

  const testVoice = () => {
    const u = new SpeechSynthesisUtterance('Hello, this is how your interviewer will sound.');
    u.rate = 1;
    window.speechSynthesis.speak(u);
  };

  const deleteAccount = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-interview`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'delete_account' }),
      });
      if (!res.ok) throw new Error();
      await supabase.auth.signOut();
      navigate('/');
    } catch {
      setDeleteError('We could not delete your data right now. Please try again later.');
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeading title="Settings" sub="Voice, privacy and account controls." />
      <div className="max-w-2xl space-y-5">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
            <Mic size={18} className="text-lime-600" /> Voice & microphone
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-ink-200">
            <li className="flex items-start gap-2">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-lime-600" />
              Your microphone is never active in the background. It is only used while you press the mic
              inside a live interview, and speech is converted to text in your browser.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-lime-600" />
              Raw audio is never recorded or stored. Only the transcribed text of your answers is saved so
              it can be evaluated.
            </li>
            <li className="flex items-start gap-2">
              <Volume2 size={16} className="mt-0.5 shrink-0 text-lime-600" />
              The interviewer speaks through your browser's built-in voice.
              <button onClick={testVoice} className="ml-1 underline hover:text-ink-900">Play a sample</button>
            </li>
          </ul>
          <label className="mt-4 flex items-center gap-3 text-sm text-ink-600">
            <input
              type="checkbox"
              checked={speakingEnabled}
              onChange={(e) => setSpeakingEnabled(e.target.checked)}
              className="h-4 w-4 accent-lime-600"
            />
            Play interviewer voice aloud during voice interviews
          </label>
          {voiceSupported === false ? (
            <p className="mt-3 rounded-lg border border-signal-amber/40 bg-signal-amber/10 px-3.5 py-2.5 text-xs text-ink-600">
              This browser does not fully support voice interviews. Text interviews work everywhere.
            </p>
          ) : null}
        </section>

        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
            <ShieldCheck size={18} className="text-lime-600" /> Privacy
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-200">
            MockMate stores only what it needs: your profile, your interview answers and your reports.
            We do not store raw microphone recordings, and we do not collect unnecessary personal
            information. All your data is protected by row-level security and visible only to you.
          </p>
        </section>

        <section className="rounded-xl border border-signal-red/25 bg-signal-red/5 p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-signal-red">
            <Trash2 size={18} /> Delete my data
          </h2>
          <p className="mt-2 text-sm text-ink-200">
            Permanently deletes your profile, interviews, answers, reports and recommendations, then signs
            you out. This cannot be undone.
          </p>
          <button onClick={() => setConfirmDelete(true)} className="mt-4 rounded-full bg-signal-red px-5 py-2.5 font-display text-sm font-semibold text-white transition-opacity hover:opacity-90">
            Delete everything
          </button>
        </section>
      </div>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete all my data?">
        <p className="text-sm leading-relaxed text-ink-200">
          This removes your profile and every interview, answer, report and recommendation permanently.
          There is no way to recover them.
        </p>
        {deleteError ? <p className="mt-3 text-sm text-signal-red">{deleteError}</p> : null}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setConfirmDelete(false)} className="btn-ghost">Cancel</button>
          <button onClick={deleteAccount} disabled={deleting} className="rounded-full bg-signal-red px-5 py-2.5 font-display text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {deleting ? 'Deleting…' : 'Yes, delete everything'}
          </button>
        </div>
      </Modal>
    </>
  );
}
