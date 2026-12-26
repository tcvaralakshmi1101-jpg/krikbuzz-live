import { BrainCircuit } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import AskMatch from '../components/AskMatch';
export default function AskMatchPage() { return <div><PageHeader eyebrow="ASK. LEARN. FOLLOW." title="Ask the Match" description="Get quick answers about the live game, based only on score and ball data recorded by Krikbuzz." /><div className="mx-auto max-w-3xl"><div className="mb-5 flex items-start gap-3 rounded-2xl border border-violet-400/15 bg-violet-400/5 p-4 text-sm leading-6 text-slate-400"><BrainCircuit className="mt-0.5 shrink-0 text-violet-300" size={19} /><p>We only answer when the match data can verify it. Ask about the score, top scorer, run rate, wickets, boundaries, or the latest over.</p></div><AskMatch /></div></div>; }
