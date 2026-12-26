import { Radio } from 'lucide-react';
export default function Scoreboard({ match, connection }) {
  if (!match) return null;
  return <section className="relative overflow-hidden rounded-3xl border border-slate-700/80 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 p-6 sm:p-8">
    <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" />
    <div className="relative flex flex-wrap items-center justify-between gap-4">
      <div><p className="eyebrow">{match.teamA} <span className="text-slate-600">vs</span> {match.teamB}</p><p className="mt-2 text-sm text-slate-400">{match.battingTeam} batting · Innings {match.currentInnings}</p></div>
      <span className="live-pill"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> LIVE</span>
    </div>
    <div className="relative mt-8 flex flex-wrap items-end justify-between gap-5">
      <div><div className="text-6xl font-black tracking-tight sm:text-7xl">{match.totalRuns}<span className="mx-1 text-slate-600">/</span>{match.wickets}</div><div className="mt-2 flex gap-4 text-sm text-slate-400"><span>OVERS <b className="text-white">{match.overs}</b></span><span>RUN RATE <b className="text-white">{Number(match.runRate || 0).toFixed(2)}</b></span></div></div>
      <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm"><div className="text-slate-400">At the crease</div><div className="mt-1 font-semibold text-white">{match.striker} <span className="text-emerald-400">*</span></div><div className="text-slate-300">{match.nonStriker}</div><div className="mt-2 border-t border-white/10 pt-2 text-slate-400">Bowler <b className="text-white">{match.bowler}</b></div></div>
    </div>
    <div className="relative mt-7 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-slate-400"><Radio size={14} className={connection === 'connected' ? 'text-emerald-400' : 'text-amber-400'} />{connection === 'connected' ? 'Live feed connected' : connection === 'reconnecting' ? 'Reconnecting to live feed…' : 'Connecting to live feed…'}</div>
  </section>;
}
