import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import api, { messageFromError } from '../services/api';
import { connectMatchSocket } from '../services/websocket';
import { useAuth } from '../context/AuthContext';

export default function FanChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('connecting');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => {
    let active = true;
    let disconnect;
    async function initialize() {
      try {
        const [{ data: history }, { data: feed }] = await Promise.all([api.get('/api/matches/demo/chat'), api.get('/api/matches/demo/feed')]);
        if (!active) return;
        setMessages(history.messages);
        const key = 'krikbuzz-seq-demo';
        const latest = feed.balls.at(-1)?.seq;
        if (!localStorage.getItem(key) && Number.isInteger(latest)) localStorage.setItem(key, String(latest));
      } catch (e) { if (active) setError(messageFromError(e)); }
      if (!active) return;
      disconnect = connectMatchSocket({ token: localStorage.getItem('krikbuzz-token'), onStatus: setStatus, onMessage(message) {
        if (message.type === 'chat') setMessages((items) => items.some((item) => item.id === message.message.id) ? items : [...items.slice(-99), message.message]);
      } });
    }
    initialize();
    return () => { active = false; disconnect?.(); };
  }, []);
  useEffect(() => end.current?.scrollIntoView({ behavior: 'smooth' }), [messages]);
  async function send(event) {
    event.preventDefault(); if (!text.trim()) return;
    setBusy(true); setError('');
    try {
      const { data } = await api.post('/api/matches/demo/chat', { text });
      setMessages((items) => items.some((item) => item.id === data.message.id) ? items : [...items, data.message]);
      setText('');
    } catch (e) { setError(messageFromError(e)); } finally { setBusy(false); }
  }
  return <section className="panel flex min-h-[480px] flex-col">
    <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-4"><div><p className="eyebrow">Live community</p><h2 className="section-title">Match chat</h2></div><span className="text-xs text-slate-500">{status === 'connected' ? '● Connected' : 'Reconnecting…'}</span></div>
    <div className="flex-1 space-y-3 overflow-y-auto py-2" aria-live="polite">{!messages.length && <p className="py-10 text-center text-sm text-slate-500">Kick off the conversation. Keep it respectful.</p>}{messages.map((message) => <article key={message.id} className={`max-w-[88%] rounded-2xl p-3 ${message.userId === user.id ? 'ml-auto bg-emerald-400/10' : 'bg-slate-800/80'}`}><div className="flex items-center justify-between gap-5"><b className="text-xs text-emerald-300">{message.name}</b><time className="text-[10px] text-slate-500">{new Date(`${message.createdAt || ''}Z`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div><p className="mt-1 break-words text-sm text-slate-200">{message.text}</p></article>)}<div ref={end} /></div>
    {error && <p className="mb-2 text-sm text-rose-300" role="alert">{error}</p>}
    <form onSubmit={send} className="mt-3 flex gap-2 border-t border-slate-800 pt-4"><label className="sr-only" htmlFor="chat-text">Chat message</label><input id="chat-text" className="input flex-1" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Share your match reaction…" /><button className="btn-primary" disabled={busy || !text.trim()} aria-label="Send message"><Send size={17} /></button></form><p className="mt-2 text-[11px] text-slate-600">Messages are moderated · Up to 5 every 10 seconds</p>
  </section>;
}
