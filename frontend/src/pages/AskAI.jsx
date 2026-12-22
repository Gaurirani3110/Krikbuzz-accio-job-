import React, { useState } from 'react';
import { apiRequest } from '../lib/api';
import { PageHeader, Card, Badge } from '../components/ui';

const SUGGESTIONS = [
  'What is the current score?',
  'How many wickets have fallen?',
  'What is the current run rate?',
  'Who is batting right now?',
  'Who is the top scorer?',
  'How many runs were scored in the previous over?',
];

export default function AskAI() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', text: "Hi! I'm Ask the Match AI. Ask me about the live demo match and I'll answer using stored match data only." }
  ]);
  const [loading, setLoading] = useState(false);

  const ask = async (q) => {
    const questionText = (q ?? question).trim();
    if (!questionText || loading) return;
    setMessages(prev => [...prev, { role: 'user', text: questionText }]);
    setQuestion('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/matches/demo/ask', { method: 'POST', body: { question: questionText } });
      setMessages(prev => [...prev, { role: 'assistant', text: data.answer }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', text: e.message || "I couldn't answer that right now." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Grounded AI"
        title="Ask the Match AI"
        description="Ask questions about the current demo match. Answers are generated from stored match data  no invented stats."
      />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_.7fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-pitch-950">Match assistant</h2>
              <p className="text-sm text-slate-500">Powered by Gemini when configured, with a safe data-based fallback.</p>
            </div>
            <Badge tone="lime">Grounded in match data</Badge>
          </div>

          <div className="h-[420px] overflow-y-auto rounded-xl border border-pitch-900/10 dark:border-white/10 bg-slate-50/60 dark:bg-white/5 p-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${m.role === 'user' ? 'bg-lime-500 text-white rounded-br-md' : 'bg-white dark:bg-[#0f1e31] border border-pitch-900/10 dark:border-white/10 text-pitch-950 dark:text-white rounded-bl-md'}`}>
                  {m.role === 'assistant' && <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-pitch-700 dark:text-lime-400">Ask the Match AI</p>}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.text}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md bg-white dark:bg-[#0f1e31] border border-pitch-900/10 dark:border-white/10 px-4 py-3 text-sm text-slate-500 dark:text-slate-300">Thinking from match data...</div>
              </div>
            )}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="mt-4 flex gap-3">
            <input className="input" value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask about score, wickets, run rate..." maxLength={300} />
            <button className="btn-primary shrink-0" disabled={loading || !question.trim()}>{loading ? 'Asking...' : 'Ask'}</button>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="text-lg font-semibold text-pitch-950">Suggested questions</h3>
            <div className="mt-3 flex flex-col gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => ask(s)} className="rounded-lg border border-pitch-900/10 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2.5 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 hover:border-lime-500/40">
                  {s}
                </button>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="text-lg font-semibold text-pitch-950">How it stays accurate</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li> Answers use stored match and delivery data.</li>
              <li> If data is missing, the AI says it can't determine it.</li>
              <li> No invented scores, players, or events.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
