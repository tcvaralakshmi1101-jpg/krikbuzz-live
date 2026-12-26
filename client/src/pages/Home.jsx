import { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, CircleDot, Radio, Sparkles, Trophy, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { messageFromError } from '../services/api';
import Scoreboard from '../components/Scoreboard';
import BallFeed from '../components/BallFeed';
import Loading from '../components/Loading';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const [{ data: matchData }, { data: feedData }] = await Promise.all([api.get('/api/matches'), api.get('/api/matches/demo/feed')]);
        if (alive) { setMatch(matchData.matches[0]); setBalls(feedData.balls); }
      } catch (e) { if (alive) setError(messageFromError(e)); }
    }
    load(); const interval = setInterval(load, 6000);
    return () => { alive = false; clearInterval(interval); };
  }, []);
  return <div className="space-y-8">
    <section className="hero-panel"><div className="relative z-10 max-w-2xl"><span className="eyebrow text-emerald-300">YOUR FRONT ROW SEAT</span><h1 className="mt-4 text-4xl font-black leading-tight text-white sm:text-6xl">The game moves.<br /><span className="text-emerald-300">Stay in the moment.</span></h1><p className="mt-5 max-w-xl text-base leading-7 text-slate-300">Every ball. Every roar. One place to follow the match, make your call, and watch it unfold live.</p><div className="mt-7 flex flex-wrap gap-3"><Link className="btn-primary" to="/live">Open live centre <ArrowRight size={17} /></Link>{user ? <Link className="btn-outline" to="/predictions">Make a prediction</Link> : <Link className="btn-outline" to="/signup">Join the fans</Link>}</div></div><div className="hero-orbit" aria-hidden="true"><div className="hero-ball"><CircleDot size={58} strokeWidth={1.2} /></div><div className="orbit-ring" /></div></section>
    <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">{match ? <Scoreboard match={match} connection="connected" /> : <section className="panel">{error ? <p className="text-rose-300">{error}</p> : <Loading />}</section>}
      <section className="panel flex flex-col justify-between"><div><p className="eyebrow">Follow every moment</p><h2 className="section-title mt-2">More than a score</h2><p className="mt-3 text-sm leading-6 text-slate-400">Make over predictions, see how the crowd is doing, and get answers grounded in the match data.</p></div><div className="mt-6 grid grid-cols-2 gap-3">{[[Trophy, 'Leaderboard', '/leaderboard'], [Users, 'Fan chat', '/chat'], [Sparkles, 'Ask the match', '/ask'], [BarChart3, 'Predictions', '/predictions']].map(([Icon, name, to]) => <Link key={to} to={to} className="feature-link"><Icon size={17} className="text-emerald-400" />{name}<ArrowRight size={14} className="ml-auto text-slate-600" /></Link>)}</div></section></div>
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]"><BallFeed balls={balls} /><section className="panel relative overflow-hidden"><div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-500/10 blur-2xl" /><div className="relative"><span className="icon-tile"><Radio size={19} /></span><p className="eyebrow mt-5">Always live · match demo</p><h2 className="section-title mt-1">A cricket match that never clocks out.</h2><p className="mt-3 text-sm leading-6 text-slate-400">The demo feed runs continuously on the server. Bring a friend, follow the ball, and predict what comes next.</p><Link className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-emerald-300" to="/live">Follow the live feed <ArrowRight size={16} /></Link></div></section></div>
  </div>;
}
