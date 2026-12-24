'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useKrikStore } from '@/store/useKrikStore';
import { useUiStore } from '@/store/useUiStore';
import { IconSend, IconChat } from '@/components/icons';
import { cx, initials, relativeTime } from '@/lib/format';

const avatarTones = [
  'bg-[#eef5f1] text-turf',
  'bg-[#fbf7ea] text-[#7a6520]',
  'bg-[#fbefed] text-[#a94438]',
  'bg-[#f3f6f5] text-ink/60',
  'bg-[#f1f4f8] text-ink/55',
];

function toneFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i)) % 997;
  return avatarTones[h % avatarTones.length];
}

export default function ChatPanel({ compact = false }: { compact?: boolean }) {
  const chat = useKrikStore(s => s.chat);
  const sendChat = useKrikStore(s => s.sendChat);
  const token = useKrikStore(s => s.token);
  const user = useKrikStore(s => s.user);
  const openAuth = useUiStore(s => s.openAuth);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.length]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      openAuth('Sign in to send chat messages.');
      return;
    }
    const clean = text.trim();
    if (!clean) return;
    setError('');
    setSending(true);
    try {
      await sendChat(clean);
      setText('');
    } catch (err) {
      const e2 = err as { message?: string; status?: number };
      setError(e2.message || 'Could not send your message.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={listRef} className={cx('min-h-0 flex-1 space-y-3 overflow-y-auto px-1 pb-2 pr-1.5', compact ? 'max-h-[46vh] md:max-h-[50vh]' : 'max-h-[52vh]')} aria-label="Fan chat messages" aria-live="polite" aria-relevant="additions">
        {chat.length === 0 ? (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-xl border border-ink/[0.07] bg-[#fafcfb] p-6 text-center">
            <IconChat className="h-6 w-6 text-ink/20" />
            <p className="mt-2 text-[13px] font-medium text-ink/65">No messages yet</p>
            <p className="mt-1 text-[11px] text-ink/40">Messages appear here in real time. Keep it respectful.</p>
          </div>
        ) : (
          chat.map((m) => {
            const mine = user?.id === m.userId;
            return (
              <motion.div key={m.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }} className={cx('flex items-start gap-2.5', mine && 'flex-row-reverse')}>
                <span className={cx('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold', toneFor(m.userName))}>{initials(m.userName)}</span>
                <div className={cx('max-w-[80%]', mine && 'text-right')}>
                  <p className="mb-1 text-[10px] text-ink/35"><span className="font-medium text-ink/60">{mine ? 'You' : m.userName}</span><span className="ml-1.5">{relativeTime(m.createdAt)}</span></p>
                  <p className={cx('inline-block break-words rounded-2xl px-3.5 py-2 text-left text-[12px] leading-snug', mine ? 'rounded-br-md bg-ink text-white' : 'rounded-tl-md bg-[#f5f7f6] text-ink/80')}>{m.text}</p>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {error && <p role="alert" className="mb-2 rounded-lg bg-[#fbefed] px-3 py-2 text-[11px] text-[#a94438]">{error}</p>}
      {!token && (
        <button type="button" onClick={() => openAuth('Sign in to send chat messages.')} className="mb-2 rounded-lg border border-ink/[0.07] bg-[#fafcfb] px-3.5 py-2.5 text-left text-[11px] text-ink/55">
          You can read chat now. <span className="font-semibold text-turf underline underline-offset-2">Sign in</span> to send a message.
        </button>
      )}

      <form onSubmit={submit} className="flex items-center gap-2 pt-1">
        <label htmlFor="chat-input" className="sr-only">Chat message</label>
        <input id="chat-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder={token ? 'Write a message...' : 'Sign in to chat'} className="input flex-1" autoComplete="off" />
        <button type="submit" disabled={sending || (Boolean(token) && !text.trim())} aria-label={token ? 'Send chat message' : 'Sign in to chat'} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-turf text-white transition hover:bg-[#18553b] disabled:opacity-35">
          {sending ? <span className="spinner !h-4 !w-4 !border-white/30 !border-t-white" /> : <IconSend className="h-[18px] w-[18px]" />}
        </button>
      </form>
      <p className="mt-2 text-[10px] text-ink/35">Limit: 5 messages per 10 seconds. Moderation is active.</p>
    </div>
  );
}
