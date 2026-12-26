import { useEffect, useState } from 'react';
import { CalendarDays, CircleUserRound, Mail, ShieldCheck, Target, Trophy } from 'lucide-react';
import api, { messageFromError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import Loading from '../components/Loading';

export default function Profile() {
  const { user } = useAuth(); const [profile, setProfile] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.get('/api/profile').then(({ data }) => setProfile(data)).catch((e) => setError(messageFromError(e))); }, []);
  if (error) return <p className="alert-error">{error}</p>;
  if (!profile) return <Loading />;
  const cards = [[Trophy, 'Prediction points', profile.stats.totalPoints || 0], [Target, 'Predictions placed', profile.stats.predictions || 0], [ShieldCheck, 'Exact calls', profile.stats.correctPredictions || 0]];
  return <div><PageHeader eyebrow="YOUR ACCOUNT" title="Profile" description="Your fan account and match-day prediction stats." /><div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]"><section className="panel"><div className="grid h-16 w-16 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300"><CircleUserRound size={32} /></div><h2 className="mt-5 text-2xl font-black text-white">{profile.user.name}</h2><p className="mt-1 text-sm text-slate-500">Krikbuzz {profile.user.role}</p><div className="mt-6 space-y-4 border-t border-slate-800 pt-5 text-sm"><p className="flex items-center gap-3 text-slate-300"><Mail size={16} className="text-slate-500" />{profile.user.email}</p><p className="flex items-center gap-3 text-slate-300"><CalendarDays size={16} className="text-slate-500" />Joined {new Date(`${profile.user.createdAt}Z`).toLocaleDateString()}</p></div></section><div className="grid content-start gap-4 sm:grid-cols-3">{cards.map(([Icon, label, value]) => <article key={label} className="panel"><span className="icon-tile"><Icon size={18} /></span><p className="mt-5 text-xs text-slate-500">{label}</p><p className="mt-1 text-3xl font-black text-white">{value}</p></article>)}</div></div></div>;
}
