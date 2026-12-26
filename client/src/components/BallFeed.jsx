import { MessageSquareText } from 'lucide-react';
export default function BallFeed({ balls = [] }) {
  return <section className="panel">
    <div className="mb-5 flex items-center justify-between"><div><p className="eyebrow">Ball by ball</p><h2 className="section-title">The latest action</h2></div><MessageSquareText className="text-emerald-400" /></div>
    {!balls.length ? <p className="py-8 text-center text-sm text-slate-500">Waiting for the first delivery…</p> : <ol className="divide-y divide-slate-800">{[...balls].slice(-30).reverse().map((ball) => {
      const wicket = Boolean(ball.wicket);
      const runs = ball.runs ?? 0;
      const label = wicket ? 'WICKET' : ball.extra_type || ball.extraType ? `${ball.extra_type || ball.extraType} +${ball.extras}` : runs === 4 ? 'FOUR' : runs === 6 ? 'SIX' : runs === 0 ? 'DOT' : `${runs} RUN${runs === 1 ? '' : 'S'}`;
      return <li key={ball.seq} className="flex gap-4 py-4"><span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xs font-black ${wicket ? 'bg-rose-500/15 text-rose-300' : runs >= 4 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-slate-800 text-slate-200'}`}>{ball.over_number ?? ball.over}.{ball.ball_number ?? ball.ball}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold text-white">{label}</span>{wicket && <span className="badge-red">Wicket</span>}</div><p className="mt-1 text-sm leading-6 text-slate-400">{ball.commentary || (wicket ? 'A wicket falls.' : `${runs} run${runs === 1 ? '' : 's'} from the delivery.`)}</p></div></li>;
    })}</ol>}
  </section>;
}
