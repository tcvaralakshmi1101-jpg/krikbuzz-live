import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Target } from 'lucide-react';
import api, { messageFromError } from '../services/api';
import PredictionCard from '../components/PredictionCard';
import PageHeader from '../components/PageHeader';
import Loading from '../components/Loading';

export default function Predictions() {
  const [data, setData] = useState(null); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const refresh = useCallback(async () => { const { data: result } = await api.get('/api/matches/demo/predictions'); setData(result); }, []);
  useEffect(() => { let alive = true; const load = () => refresh().catch((e) => { if (alive) setError(messageFromError(e)); }); load(); const interval = setInterval(load, 5000); return () => { alive = false; clearInterval(interval); }; }, [refresh]);
  async function submit(payload) { try { await api.post('/api/matches/demo/predictions', payload); setNotice(`Your ${payload.bucket} runs call is locked in for over ${payload.over}.`); await refresh(); } catch (e) { throw messageFromError(e); } }
  if (!data && !error) return <Loading />;
  const currentPrediction = data?.predictions.find((item) => item.innings === data.openInnings && item.over === data.openOver);
  return <div><PageHeader eyebrow="READ THE GAME" title="Over predictions" description="Call the runs range before the over starts. Correct calls score 10 points; adjacent calls score 3." />
    <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]"><div className="space-y-5"><PredictionCard innings={data?.openInnings || 1} over={data?.openOver || 1} prediction={currentPrediction} disabled={Boolean(error)} onSubmit={submit} />{notice && <p className="flex items-center gap-2 text-sm text-emerald-300" role="status"><CheckCircle2 size={16} />{notice}</p>}{error && <p className="alert-error" role="alert">{error}</p>}<section className="panel"><p className="eyebrow">How scoring works</p><div className="mt-4 grid gap-3 sm:grid-cols-3">{[['Exact bucket', '10 pts'], ['Adjacent bucket', '3 pts'], ['Other', '0 pts']].map(([label, points]) => <div key={label} className="rounded-xl bg-slate-800/70 p-3"><p className="text-xs text-slate-400">{label}</p><p className="mt-1 font-black text-white">{points}</p></div>)}</div></section></div>
      <section className="panel"><div className="mb-5 flex items-center gap-3"><span className="icon-tile"><Target size={19} /></span><div><p className="eyebrow">Your match record</p><h2 className="section-title">Recent predictions</h2></div></div>{!data?.predictions.length ? <p className="py-8 text-center text-sm text-slate-500">Your calls will show here after your first prediction.</p> : <div className="space-y-3">{data.predictions.map((item, index) => <article key={`${item.innings}-${item.over}-${index}`} className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4"><div><p className="text-sm font-bold text-white">Innings {item.innings} · Over {item.over}</p><p className="mt-1 text-xs text-slate-500">Pick: {item.bucket}{item.actualRuns != null && ` · Actual: ${item.actualRuns} runs`}</p></div><div className="text-right"><p className="font-black text-emerald-300">{item.points} pts</p><p className="text-[10px] text-slate-500">{item.actualRuns == null ? item.locked ? 'In progress' : 'Open' : 'Scored'}</p></div></article>)}</div>}</section>
    </div>
  </div>;
}
