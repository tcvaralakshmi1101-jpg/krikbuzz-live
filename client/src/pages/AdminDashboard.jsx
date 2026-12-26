import { useEffect, useState } from 'react';
import { Activity, Database, MessageSquare, Radio, Target, Users } from 'lucide-react';
import api, { messageFromError } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loading from '../components/Loading';

export default function AdminDashboard() {
  const [data, setData] = useState(null); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState(false);
  async function load() { const { data: result } = await api.get('/api/admin/dashboard'); setData(result); }
  useEffect(() => { load().catch((e) => setError(messageFromError(e))); }, []);
  async function simulate() { setBusy(true); setError(''); setNotice(''); try { await api.post('/api/matches/demo/simulate'); setNotice('A delivery was generated and broadcast.'); await load(); } catch (e) { setError(messageFromError(e)); } finally { setBusy(false); } }
  if (!data && !error) return <Loading />;
  const stats = data?.stats || {};
  const cards = [[Users, 'Registered fans', stats.users], [Database, 'Balls generated', stats.balls], [MessageSquare, 'Chat messages', stats.chatMessages], [Target, 'Predictions', stats.predictions], [Radio, 'Simulator', stats.simulatorRunning ? 'Running' : 'Stopped']];
  return <div><PageHeader eyebrow="OPERATIONS" title="Admin dashboard" description="Live service metrics and match controls." action={<button className="btn-primary" onClick={simulate} disabled={busy}><Activity size={17} />{busy ? 'Simulating…' : 'Simulate delivery'}</button>} />
    {error && <p className="alert-error mb-4" role="alert">{error}</p>}{notice && <p className="mb-4 text-sm text-emerald-300" role="status">{notice}</p>}{data && <><div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([Icon, label, value]) => <article key={label} className="panel"><span className="icon-tile"><Icon size={18} /></span><p className="mt-4 text-xs text-slate-500">{label}</p><p className="mt-1 text-3xl font-black text-white">{value ?? 0}</p></article>)}</div><div className="grid gap-6 lg:grid-cols-2"><section className="panel"><div className="mb-4 flex items-center gap-3"><Radio className="text-emerald-300" /><h2 className="section-title">Matches</h2></div>{data.matches.map((match) => <article key={match.id} className="rounded-xl border border-slate-800 p-4"><div className="flex justify-between"><b className="text-white">{match.teamA} vs {match.teamB}</b><span className="live-pill">{match.status}</span></div><p className="mt-2 text-sm text-slate-400">Innings {match.innings} · {match.runs}/{match.wickets} · {match.legalBalls} legal balls</p></article>)}</section><section className="panel"><h2 className="section-title">Recent community activity</h2><div className="mt-4 space-y-3">{data.recentChat.length ? data.recentChat.map((item) => <p key={item.id} className="rounded-lg bg-slate-800/60 p-3 text-sm text-slate-300"><b className="text-emerald-300">{item.name}: </b>{item.message}</p>) : <p className="text-sm text-slate-500">No chat messages yet.</p>}</div></section></div></>}</div>;
}
