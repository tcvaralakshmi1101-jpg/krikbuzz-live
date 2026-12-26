import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { messageFromError } from '../services/api';

export default function Login() {
  const { login, loading } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' }); const [error, setError] = useState('');
  async function submit(event) { event.preventDefault(); setError(''); try { await login(form); navigate(location.state?.from || '/', { replace: true }); } catch (e) { setError(messageFromError(e)); } }
  return <div className="auth-wrap"><section className="auth-card"><div className="icon-tile"><LockKeyhole size={20} /></div><p className="eyebrow mt-5">WELCOME BACK</p><h1 className="mt-2 text-3xl font-black text-white">Back in the game.</h1><p className="mt-2 text-sm text-slate-400">Sign in to pick up where you left off.</p><form onSubmit={submit} className="mt-7 space-y-4"><label className="field-label">Email address<div className="input-icon"><Mail size={17} /><input className="input" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div></label><label className="field-label">Password<div className="input-icon"><LockKeyhole size={17} /><input className="input" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div></label>{error && <p className="alert-error" role="alert">{error}</p>}<button className="btn-primary w-full justify-center" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button></form><p className="mt-6 text-center text-sm text-slate-500">New to the boundary? <Link to="/signup" className="font-bold text-emerald-300">Create an account</Link></p></section></div>;
}
