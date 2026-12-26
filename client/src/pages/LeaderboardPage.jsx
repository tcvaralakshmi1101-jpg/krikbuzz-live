import { useEffect, useState } from 'react';
import { Crown } from 'lucide-react';
import api, { messageFromError } from '../services/api';
import Leaderboard from '../components/Leaderboard';
import PageHeader from '../components/PageHeader';
import Loading from '../components/Loading';

export default function LeaderboardPage() {
  const [rankings, setRankings] = useState(null); const [error, setError] = useState('');
  useEffect(() => { let alive = true; async function load() { try { const { data } = await api.get('/api/matches/demo/leaderboard'); if (alive) setRankings(data.rankings); } catch (e) { if (alive) setError(messageFromError(e)); } } load(); const timer = setInterval(load, 10000); return () => { alive = false; clearInterval(timer); }; }, []);
  return <div><PageHeader eyebrow="FAN COMPETITION" title="Leaderboard" description="Every over is a chance to climb the table. Prediction points update as overs finish." />{error && <p className="alert-error mb-4">{error}</p>}{rankings ? <div className="grid gap-6 lg:grid-cols-[1.3fr_.7fr]"><Leaderboard rankings={rankings} /><section className="panel"><span className="icon-tile"><Crown size={19} /></span><p className="eyebrow mt-5">Play smart</p><h2 className="section-title mt-2">Know your cricket.</h2><p className="mt-3 text-sm leading-6 text-slate-400">Pick an exact runs bucket for 10 points or land one away for 3. Your calls score automatically when each over is complete.</p></section></div> : <Loading />}</div>;
}
