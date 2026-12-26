import { useState } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import api, { messageFromError } from '../services/api';
const suggestions = ['What is the current score?', 'Who is the top scorer?', 'What is the run rate?', 'How many fours have been hit?', 'How many runs in the last over?'];
export default function AskMatch() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function ask(value = question) {
    if (!value.trim()) return;
    setQuestion(value); setError(''); setAnswer(''); setBusy(true);
    try { const { data } = await api.post('/api/matches/demo/ask', { question: value }); setAnswer(data.answer); }
    catch (e) { setError(messageFromError(e)); } finally { setBusy(false); }
  }
  return <section className="panel"><div className="mb-5 flex items-center gap-3"><span className="icon-tile"><Sparkles size={19} /></span><div><p className="eyebrow">Match intelligence</p><h2 className="section-title">Ask the Match</h2></div></div><p className="mb-4 text-sm text-slate-400">Answers are based on recorded demo-match data.</p>
    <div className="flex gap-2"><label htmlFor="match-question" className="sr-only">Ask a question about this match</label><input id="match-question" className="input min-w-0 flex-1" maxLength={300} value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') ask(); }} placeholder="Ask about the match…" /><button onClick={() => ask()} className="btn-primary" disabled={busy || !question.trim()} aria-label="Ask question">{busy ? <span className="animate-pulse">…</span> : <ArrowUpRight size={18} />}</button></div>
    <div className="mt-4 flex flex-wrap gap-2">{suggestions.map((item) => <button key={item} className="chip" onClick={() => ask(item)} disabled={busy}>{item}</button>)}</div>
    {error && <p className="mt-4 text-sm text-rose-300" role="alert">{error}</p>}{answer && <div className="mt-5 rounded-2xl border border-violet-400/20 bg-violet-400/5 p-4" aria-live="polite"><p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-violet-300">Match answer</p><p className="text-sm leading-6 text-slate-200">{answer}</p></div>}
  </section>;
}
