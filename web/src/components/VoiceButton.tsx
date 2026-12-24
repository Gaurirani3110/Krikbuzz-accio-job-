'use client';

import { useEffect, useRef, useState } from 'react';
import { IconMic } from '@/components/icons';
import { cx } from '@/lib/format';

interface Props {
  onResult: (text: string) => void;
  className?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function VoiceButton({ onResult, className }: Props) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('');
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    setSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => {
      try { recRef.current?.stop(); } catch { /* ignore */ }
    };
  }, []);

  function toggle() {
    if (!supported) {
      setMessage('Voice input is not supported in this browser. Type your question instead.');
      return;
    }
    if (listening) {
      try { recRef.current?.stop(); } catch { /* ignore */ }
      setListening(false);
      return;
    }
    setMessage('');
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    recRef.current = rec;
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) onResult(transcript.trim());
    };
    rec.onerror = (event) => {
      setListening(false);
      const code = event?.error || '';
      if (code === 'not-allowed' || code === 'service-not-allowed') setMessage('Microphone access was blocked. Allow it in your browser or type instead.');
      else if (code === 'no-speech') setMessage('No speech was detected. Try again or type your question.');
      else setMessage('Voice input failed. Type your question instead.');
    };
    rec.onend = () => setListening(false);
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setMessage('Voice input could not start. Type your question instead.');
    }
  }

  return (
    <div className={cx('flex flex-col items-end gap-1', className)}>
      <button
        type="button"
        onClick={toggle}
        aria-label={listening ? 'Stop voice input' : 'Ask with voice'}
        aria-pressed={listening}
        title={supported ? (listening ? 'Stop listening' : 'Ask with voice') : 'Voice input is not supported in this browser. Type instead.'}
        className={cx(
          'flex h-11 w-11 items-center justify-center rounded-full border transition-colors',
          listening
            ? 'border-iron bg-[#fbf0ed] text-iron'
            : 'border-ink/[0.08] bg-white text-ink/55 hover:border-ink/20 hover:text-ink',
          !supported && 'opacity-55'
        )}
      >
        <IconMic className="h-[18px] w-[18px]" />
      </button>
      {message && (
        <p className="max-w-[220px] text-right text-[10px] leading-snug text-ink/45" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
