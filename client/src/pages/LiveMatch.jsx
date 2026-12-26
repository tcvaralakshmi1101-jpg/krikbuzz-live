import { useEffect, useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import api, { messageFromError } from '../services/api';
import { connectMatchSocket } from '../services/websocket';
import Scoreboard from '../components/Scoreboard';
import BallFeed from '../components/BallFeed';
import AskMatch from '../components/AskMatch';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';

export default function LiveMatch() {
  const [match, setMatch] = useState(null); const [balls, setBalls] = useState([]); const [connection, setConnection] = useState('connecting'); const [error, setError] = useState('');
  useEffect(() => {
    let alive = true; let disconnect;
    async function init() {
      try {
        const [{ data: matches }, { data: feed }] = await Promise.all([api.get('/api/matches'), api.get('/api/matches/demo/feed')]);
        if (!alive) return;
        setMatch(matches.matches.find((item) => item.id === 'demo'));
        setBalls(feed.balls);
        const seqKey = 'krikbuzz-seq-demo';
        const latestSeq = feed.balls.at(-1)?.seq;
        if (!localStorage.getItem(seqKey) && Number.isInteger(latestSeq)) localStorage.setItem(seqKey, String(latestSeq));
        disconnect = connectMatchSocket({ matchId: 'demo', token: async () => (await api.get('/api/ws-token?matchId=demo')).data.token, onStatus: setConnection, onMessage(message) {
          if (message.type === 'ball') {
            const ball = { ...message, over_number: message.over ?? message.over_number, ball_number: message.ball ?? message.ball_number, commentary: message.commentary };
            setBalls((items) => items.some((item) => item.seq === ball.seq) ? items.map((item) => item.seq === ball.seq ? { ...item, ...ball } : item) : [...items.slice(-59), ball]);
            setMatch((current) => current && ({ ...current, currentInnings: message.innings, totalRuns: message.totalRuns, wickets: message.wickets, overs: message.overs, runRate: message.runRate, legalBalls: message.legalBalls, striker: message.striker || current.striker, nonStriker: message.nonStriker || current.nonStriker, bowler: message.currentBowler || current.bowler }));
          } else if (message.type === 'commentary') setBalls((items) => items.map((item) => item.seq === message.seq ? { ...item, commentary: message.commentary } : item));
        } });
      } catch (e) { if (alive) setError(messageFromError(e)); }
    }
    init(); return () => { alive = false; disconnect?.(); };
  }, []);
  if (error) return <div className="panel text-rose-300" role="alert">{error}</div>;
  return <div><PageHeader eyebrow="DEMO MATCH · ALWAYS LIVE" title="Live Match Centre" description="Every delivery from Harbour Hawks vs Metro Falcons, updated as it happens." action={<span className="live-pill"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> LIVE</span>} />
    {!match ? <Loading /> : <div className="space-y-6"><Scoreboard match={match} connection={connection} /><div className="grid gap-6 xl:grid-cols-[1.35fr_.8fr]"><BallFeed balls={balls} /><div className="space-y-6"><section className="panel"><p className="eyebrow">Last six deliveries</p><div className="mt-4 flex flex-wrap gap-2">{balls.slice(-6).map((ball) => <span key={ball.seq} className={`ball-chip ${ball.wicket ? 'bg-rose-500/15 text-rose-300' : (ball.runs ?? 0) >= 4 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-slate-800 text-slate-200'}`}>{ball.over_number ?? ball.over}.{ball.ball_number ?? ball.ball} · {ball.wicket ? 'W' : ball.runs}</span>)}{!balls.length && <span className="text-sm text-slate-500">No deliveries yet</span>}</div><div className="mt-5 flex items-center gap-2 text-xs text-slate-500"><ArrowDownToLine size={14} /> Reconnects recover missed balls automatically</div></section><AskMatch /></div></div></div>}
  </div>;
}
