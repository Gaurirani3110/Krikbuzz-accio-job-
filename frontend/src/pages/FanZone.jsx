import React, { useEffect, useRef, useState } from 'react';
import { apiRequest, wsUrl } from '../lib/api';
import { PageHeader, Card, Spinner, ErrorState, Badge } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function FanZone() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState('ok');
  const [aiOn, setAiOn] = useState(true);
  const listRef = useRef(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const data = await apiRequest('/api/matches/demo/chat?limit=100');
      setMessages(data || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const ws = new WebSocket(wsUrl('demo', 0));
    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg?.type === 'chat' && msg.message) {
          setMessages(prev => (prev.some(m => m.id === msg.message.id) ? prev : [...prev, msg.message]));
        }
      } catch {}
    };
    return () => { try { ws.close(); } catch {} };
  }, []);

  useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }, [messages]);

  const aiReply = (userText) => {
    const t = userText.toLowerCase();
    if (t.includes('who') && t.includes('win')) return "AI Predict: It's close! Based on current momentum, the chasing side needs to keep wickets in hand. (For fun prediction only.)";
    if (t.includes('score') || t.includes('run')) return "AI Predict: Expect 7-10 runs in the next over if the striker stays on strike. Want a ball-by-ball prediction? Turn it on and ask!";
    if (t.includes('six') || t.includes('wicket')) return "AI Predict: Big moment coming ?? I feel a boundary or a wicket in the next 2 balls!";
    return "AI Predict: Good call! My fun guess: next over looks like 6-10 runs. Keep cheering! ??";
  };

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const msgText = text.trim();
    setSending(true); setNotice('');
    try {
      const msg = await apiRequest('/api/matches/demo/chat', { method: 'POST', body: { text: msgText } });
      setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg]);
      setText('');
      if (aiOn) {
        const aiMsg = {
          id: `ai-${Date.now()}`,
          userName: 'Krikbuzz AI',
          text: aiReply(msgText),
          createdAt: new Date().toISOString(),
          isAi: true,
        };
        setTimeout(() => setMessages(prev => [...prev, aiMsg]), 500);
      }
    } catch (err) {
      setNoticeTone('err');
      setNotice(err.message || 'Could not send message.');
    } finally { setSending(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fan Zone"
        title="Match Chat"
        description="Cheer, react, and chat live. Turn on AI Predictor for fun match predictions while you chat."
        action={<Badge tone="demo">DEMO MATCH</Badge>}
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_.7fr]">
        <div className="rounded-3xl overflow-hidden border border-white/10 bg-[#0f1e31] shadow-panel">
          <div className="px-5 py-4 bg-gradient-to-r from-pitch-900 to-pitch-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-lime-500 text-pitch-950 flex items-center justify-center font-bold">K</div>
              <div>
                <p className="font-semibold text-white">Krikbuzz Live Fan Room</p>
                <p className="text-xs text-white/60">IND vs AUS ? live demo chat</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-red-500/15 px-3 py-1 text-xs text-red-200"><span className="h-2 w-2 rounded-full bg-red-400 animate-pulse"></span>Live</span>
            </div>
          </div>

          <div ref={listRef} className="h-[460px] overflow-y-auto px-4 sm:px-5 py-5 space-y-3 bg-[radial-gradient(circle_at_top,rgba(184,240,60,0.08),transparent_40%),linear-gradient(180deg,#0d1a2b,#0f1e31)]">
            {loading ? <Spinner label="Loading messages..." /> : error ? <ErrorState message={error} onRetry={load} /> : messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-center">
                <div>
                  <div className="mx-auto mb-3 h-14 w-14 rounded-2xl bg-white/5 flex items-center justify-center text-2xl">??</div>
                  <p className="text-white font-medium">No messages yet</p>
                  <p className="text-sm text-white/50 mt-1">Start the conversation. Ask AI to predict the next over!</p>
                </div>
              </div>
            ) : messages.map((m) => {
              const mine = !m.isAi && (m.userId === user?.id || m.userName === user?.name);
              const isAi = m.isAi || m.userName === 'Krikbuzz AI';
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] px-4 py-3 rounded-2xl ${mine ? 'bg-lime-500 text-pitch-950 rounded-br-md' : isAi ? 'bg-[#1a3552] text-white border border-lime-400/20 rounded-bl-md' : 'bg-white/10 text-white rounded-bl-md'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-semibold ${mine ? 'text-pitch-900' : isAi ? 'text-lime-300' : 'text-white/80'}`}>{isAi ? '?? Krikbuzz AI' : m.userName}</span>
                      <span className={`text-[11px] ${mine ? 'text-pitch-900/60' : 'text-white/40'}`}>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-sm leading-relaxed">{m.text}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {notice && <div className={`mx-4 mt-3 rounded-lg px-4 py-2.5 text-sm ${noticeTone === 'ok' ? 'bg-emerald-500/10 text-emerald-200' : 'bg-red-500/10 text-red-200'}`}>{notice}</div>}

          <form onSubmit={send} className="p-4 border-t border-white/10 bg-[#0d1a2b]">
            <div className="flex gap-3">
              <input className="input !bg-white/5 !border-white/10 !text-white !placeholder:text-white/35" value={text} onChange={e => setText(e.target.value)} placeholder="Type a message... (try: who will win?)" maxLength={300} />
              <button className="btn-primary shrink-0 !px-6" disabled={sending || !text.trim()}>{sending ? '...' : 'Send'}</button>
            </div>
            <p className="mt-2 text-xs text-white/35">Moderated chat. Max 5 messages / 10 sec. AI replies are fun predictions (not real match data).</p>
          </form>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-pitch-950 dark:text-white">AI Predictor</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Get fun prediction replies in chat.</p>
              </div>
              <button type="button" role="switch" aria-checked={aiOn} onClick={() => setAiOn(v=>!v)}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition ${aiOn ? 'bg-lime-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition mt-0.5 ${aiOn ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {['Who will win this match?', 'Predict next over runs', 'Will there be a wicket?'].map(q => (
                <button key={q} onClick={() => setText(q)} className="w-full text-left rounded-xl bg-slate-50 dark:bg-white/5 hover:bg-lime-500/10 px-4 py-3 text-sm text-slate-700 dark:text-slate-200 transition">
                  {q}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-lg font-semibold text-pitch-950 dark:text-white">Match vibes</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-4 text-center"><div className="text-2xl">??</div><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Big moments</p></div>
              <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-4 text-center"><div className="text-2xl">??</div><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Ball-by-ball</p></div>
              <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-4 text-center"><div className="text-2xl">??</div><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">AI predictions</p></div>
              <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-4 text-center"><div className="text-2xl">??</div><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Compete</p></div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
