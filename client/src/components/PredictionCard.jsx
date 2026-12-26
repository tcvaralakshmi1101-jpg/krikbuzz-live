import { useState } from 'react';
const buckets = ['0-5', '6-10', '11+'];
export default function PredictionCard({ innings, over, onSubmit, prediction, disabled }) {
  const [bucket, setBucket] = useState('6-10');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await onSubmit({ innings, over, bucket }); } catch (e) { setError(e); } finally { setBusy(false); }
  }
  return <section className="panel"><p className="eyebrow">Over {over}</p><h2 className="section-title">Call the next over</h2><p className="mt-2 text-sm text-slate-400">Pick a runs range before the first ball. One prediction per over.</p>
    {prediction ? <div className="mt-5 rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-4"><p className="text-sm text-slate-300">Your pick: <b className="text-emerald-300">{prediction.bucket} runs</b></p><p className="mt-1 text-xs text-slate-500">{prediction.actualRuns == null ? 'Prediction saved · waiting for the over to finish' : `Over finished · ${prediction.points} points`}</p></div> : <form onSubmit={submit} className="mt-5"><fieldset disabled={disabled || busy} className="grid grid-cols-3 gap-2">{buckets.map((option) => <label key={option} className={`cursor-pointer rounded-xl border p-3 text-center text-sm font-bold transition ${bucket === option ? 'border-emerald-400 bg-emerald-400/10 text-emerald-300' : 'border-slate-700 text-slate-400 hover:border-slate-500'}`}><input className="sr-only" type="radio" name="bucket" value={option} checked={bucket === option} onChange={() => setBucket(option)} />{option}</label>)}</fieldset><button className="btn-primary mt-4 w-full" disabled={disabled || busy}>{busy ? 'Saving…' : 'Lock in prediction'}</button>{error && <p className="mt-3 text-sm text-rose-300" role="alert">{error}</p>}</form>}
  </section>;
}
