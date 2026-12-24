'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useKrikStore } from '@/store/useKrikStore';
import { useUiStore } from '@/store/useUiStore';
import { cx, initials } from '@/lib/format';

const EMOJIS = ['\u{1F44F}', '\u{1F525}', '\u{1F3CF}', '\u{1F4A5}', '\u{1F64C}', '\u{1F62E}', '\u{1F389}', '\u{1F499}'];

type FloatEmoji = { id: number; emoji: string; left: number };

export default function FanZonePage() {
  const match = useKrikStore(s => s.match);
  const chat = useKrikStore(s => s.chat);
  const sendChat = useKrikStore(s => s.sendChat);
  const token = useKrikStore(s => s.token);
  const user = useKrikStore(s => s.user);
  const openAuth = useUiStore(s => s.openAuth);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [floats, setFloats] = useState<FloatEmoji[]>([]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const idRef = useRef(1);

  useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }, [chat.length]);

  const scoreLine = useMemo(() => {
    if (!match) return '';
    const bat = match.score?.[match.battingTeam];
    if (!bat) return match.teamA.shortName + ' v ' + match.teamB.shortName;
    return match.battingTeam + ' ' + bat.runs + '/' + bat.wickets + ' (' + bat.overs + ')';
  }, [match]);

  function pushFloat(emoji: string) {
    const id = idRef.current++;
    setFloats((f) => [...f, { id, emoji, left: 15 + Math.random() * 70 }]);
    setTimeout(() => setFloats((f) => f.filter(x => x.id !== id)), 1400);
  }

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!token) { openAuth('Sign in to send chat messages.'); return; }
    const clean = text.trim();
    if (!clean) return;
    setError(''); setSending(true);
    try { await sendChat(clean); setText(''); }
    catch (err) { setError((err as { message?: string }).message || 'Could not send message.'); }
    finally { setSending(false); }
  }

  async function sendEmoji(emoji: string) {
    if (!token) { openAuth('Sign in to react in fan chat.'); return; }
    setError('');
    try { await sendChat(emoji); pushFloat(emoji); }
    catch (err) { setError((err as { message?: string }).message || 'Could not send reaction.'); }
  }

  return (
    <main className="mx-auto w-full max-w-[1240px] px-4 pb-28 pt-4 md:px-6 md:pb-10 md:pt-5">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <section className="surface p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-ink/45">Fan Zone</p>
              <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.03em] text-ink sm:text-[28px]">Match chat</h1>
              <p className="mt-1 text-[13px] text-ink/55">Cheer, react, and chat live.</p>
            </div>
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-ink/[0.08] bg-[#fafcfb] px-3 py-2">
              <span className="h-1.5 w-1.5 rounded-full bg-turf live-dot" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[9px] font-medium uppercase tracking-[0.06em] text-ink/35">Live score</p>
                <p className="number-tab text-[13px] font-semibold text-ink">{scoreLine || 'Loading...'}</p>
              </div>
            </div>
          </div>
          {match?.target ? <p className="mt-2 text-[11px] text-ink/45">Target {match.target}</p> : null}
        </section>

        <section className="surface relative flex min-h-[62dvh] flex-col overflow-hidden" aria-label="Live chat">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {floats.map((f) => (
              <span key={f.id} className="absolute bottom-24 text-2xl animate-[floatUp_1.4s_ease-out_forwards]" style={{ left: f.left + '%' }}>{f.emoji}</span>
            ))}
          </div>

          <div className="border-b border-ink/[0.07] px-4 py-3 sm:px-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">Live chat</h2>
                <p className="text-[11px] text-ink/40">{chat.length} message{chat.length === 1 ? '' : 's'}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f7f5] px-2.5 py-1 text-[10px] font-medium text-turf">
                <span className="h-1.5 w-1.5 rounded-full bg-turf live-dot" /> Live
              </span>
            </div>

            <div className="mt-3 -mx-1 overflow-x-auto no-scrollbar px-1">
              <div className="flex w-max gap-2">
                {EMOJIS.map((e) => (
                  <button key={e} type="button" onClick={() => void sendEmoji(e)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-[#fafcfb] text-[18px] active:scale-95 hover:border-turf/25 hover:bg-[#f3f8f5]" aria-label="Send reaction">
                    {e}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-2 text-[10px] text-ink/35">Tap an emoji to cheer.</p>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 sm:px-5" aria-live="polite">
            {chat.length === 0 ? (
              <div className="flex h-full min-h-[180px] items-center justify-center rounded-xl border border-ink/[0.07] bg-[#fafcfb] p-6 text-center">
                <div>
                  <p className="text-[13px] font-medium text-ink/70">No messages yet</p>
                  <p className="mt-1 text-[11px] text-ink/45">Be the first to cheer for your team.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {chat.map((m) => {
                  const mine = user?.id === m.userId;
                  const isEmoji = m.text.length <= 8 && /\p{Extended_Pictographic}/u.test(m.text);
                  return (
                    <div key={m.id} className={cx('flex items-start gap-2.5', mine && 'flex-row-reverse')}>
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f1f5f3] text-[9px] font-semibold text-ink/60">{initials(m.userName)}</span>
                      <div className={cx('min-w-0 max-w-[78%]', mine && 'text-right')}>
                        <p className="mb-1 text-[10px] text-ink/35"><span className="font-medium text-ink/60">{mine ? 'You' : m.userName}</span></p>
                        <p className={cx('inline-block break-words rounded-2xl px-3.5 py-2 text-left', isEmoji ? 'bg-transparent px-1 py-1 text-[24px] leading-none' : 'text-[12px] leading-snug', !isEmoji && (mine ? 'rounded-br-md bg-ink text-white' : 'rounded-tl-md bg-[#f5f7f6] text-ink/80'))}>{m.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-ink/[0.07] px-4 py-3 sm:px-5">
            {error && <p role="alert" className="mb-2 rounded-lg bg-[#fbefed] px-3 py-2 text-[11px] text-[#a94438]">{error}</p>}
            {!token && (
              <button type="button" onClick={() => openAuth('Sign in to send chat messages.')} className="mb-2 w-full rounded-lg border border-ink/[0.07] bg-[#fafcfb] px-3.5 py-2.5 text-left text-[11px] text-ink/55">
                You can read chat now. <span className="font-semibold text-turf underline underline-offset-2">Sign in</span> to send a message.
              </button>
            )}

            <form onSubmit={submit} className="flex items-center gap-2">
              <label htmlFor="fz-input" className="sr-only">Chat message</label>
              <input id="fz-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder={token ? 'Write a message...' : 'Sign in to chat'} className="input min-w-0 flex-1" autoComplete="off" />
              <button type="submit" disabled={sending || (Boolean(token) && !text.trim())} className="btn-primary !h-11 shrink-0 !px-4">{sending ? '...' : 'Send'}</button>
            </form>
            <p className="mt-2 text-[10px] text-ink/35">Limit: 5 messages per 10 seconds.</p>
          </div>
        </section>
      </div>

      <style jsx>{`
        @keyframes floatUp { 0% { transform: translateY(0) scale(0.9); opacity: 0; } 15% { opacity: 1; } 100% { transform: translateY(-140px) scale(1.2); opacity: 0; } }
      `}</style>
    </main>
  );
}
