'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useKrikStore } from '@/store/useKrikStore';
import VoiceButton from '@/components/VoiceButton';
import MarkdownMessage from '@/components/MarkdownMessage';
import { IconChat, IconSend } from '@/components/icons';
import { cx } from '@/lib/format';

const SUGGESTIONS = [
  'Who is the top scorer?',
  'What is the score?',
  'How many runs in the last over?',
  'What is the run rate?',
];

/**
 * Match Q&A panel. It sits inside the Live tab, not on a
 * dedicated screen and never opens as a popup.
 */
export default function AskPanel({ compact = false }: { compact?: boolean }) {
  const askHistory = useKrikStore(s => s.askHistory);
  const askQuestion = useKrikStore(s => s.askQuestion);
  const readAloud = useKrikStore(s => s.prefs.readAloud);
  const setPref = useKrikStore(s => s.setPref);
  const [question, setQuestion] = useState('');
  const [expanded, setExpanded] = useState(true);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [askHistory, expanded]);

  async function ask(q: string) {
    const clean = q.trim();
    if (!clean) return;
    setQuestion('');
    await askQuestion(clean);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    void ask(question);
  }

  return (
    <section id="ask-match" aria-labelledby="ask-chat-title" className="surface overflow-hidden scroll-mt-24">
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eef6f1] text-turf">
            <IconChat className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-ink/40">Match Q&A</p>
            <h2 id="ask-chat-title" className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-ink">Ask about this match</h2>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPref('readAloud', !readAloud)}
            aria-pressed={readAloud}
            className={cx(
              'hidden rounded-full px-2.5 py-1.5 text-[10px] font-medium transition-colors sm:block',
              readAloud ? 'bg-[#eef6f1] text-turf' : 'text-ink/45 hover:bg-ink/[0.04] hover:text-ink/70'
            )}
          >
            Read answers {readAloud ? 'on' : 'off'}
          </button>
          {compact && (
            <button
              type="button"
              onClick={() => setExpanded(v => !v)}
              aria-expanded={expanded}
              className="rounded-full px-2.5 py-1.5 text-[10px] font-medium text-ink/45 transition-colors hover:bg-ink/[0.04] hover:text-ink/70"
            >
              {expanded ? 'Hide' : 'Open'}
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <p className="text-[11px] leading-relaxed text-ink/45">
            Answers come from stored match data. If the data is missing, it says so.
          </p>

          <div
            ref={listRef}
            className={cx('mt-3 space-y-3 overflow-y-auto px-0.5 pb-1', compact ? 'max-h-[320px]' : 'max-h-[400px]')}
            aria-label="Match Q&A conversation"
            aria-live="polite"
          >
            {askHistory.length === 0 ? (
              <div className="rounded-2xl bg-[#f8fafc] p-4">
                <p className="text-[12px] leading-relaxed text-ink/55">
                  Ask about the score, top scorer, run rate, or the last over.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {SUGGESTIONS.slice(0, 3).map(q => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void ask(q)}
                      className="rounded-full border border-ink/[0.08] bg-white px-3 py-1.5 text-[11px] font-medium text-ink/65 transition-colors hover:border-turf/30 hover:text-turf"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              askHistory.map((entry) => (
                <div key={entry.id} className="space-y-2">
                  <div className="flex justify-end">
                    <p className="max-w-[86%] rounded-2xl rounded-br-md bg-ink px-3.5 py-2 text-[12px] leading-snug text-white">
                      {entry.question}
                    </p>
                  </div>
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-start gap-2.5"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f1f5f3] text-[9px] font-semibold text-ink/55">A</span>
                    <div className="max-w-[88%] rounded-2xl rounded-tl-md bg-[#f6f8fb] px-3.5 py-2.5 text-[12px] leading-relaxed text-ink">
                      {entry.pending && (
                        <span className="flex min-h-[36px] items-center gap-2 text-ink/45">
                          <span className="spinner !h-3.5 !w-3.5" /> Checking match data...
                        </span>
                      )}
                      {entry.error && <span role="alert" className="text-iron">{entry.error}</span>}
                      {entry.answer && <MarkdownMessage>{entry.answer}</MarkdownMessage>}
                    </div>
                  </motion.div>
                </div>
              ))
            )}
          </div>

          {askHistory.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {SUGGESTIONS.map(q => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void ask(q)}
                  className="rounded-full border border-ink/[0.07] px-2.5 py-1 text-[10px] font-medium text-ink/45 transition-colors hover:border-turf/25 hover:text-turf"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={submit} className="mt-3 flex items-end gap-2">
            <label htmlFor="ask-input" className="sr-only">Match Q&A</label>
            <input
              id="ask-input"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={300}
              placeholder="Ask about score, top scorer, run rate..."
              className="input flex-1"
              autoComplete="off"
            />
            <VoiceButton onResult={(transcript) => setQuestion(transcript)} />
            <button
              type="submit"
              disabled={!question.trim()}
              aria-label="Send question"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-white transition hover:bg-[#2e364b] disabled:opacity-35"
            >
              <IconSend className="h-[18px] w-[18px]" />
            </button>
          </form>
          <p className="mt-2 text-[10px] leading-relaxed text-ink/35">
            Answers use stored ball and match data only.
          </p>
        </div>
      )}
    </section>
  );
}

