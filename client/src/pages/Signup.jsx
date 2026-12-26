import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { messageFromError } from '../services/api';

export default function Signup() {
  const { signup, loading } = useAuth(); const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' }); const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    if (form.password.length < 8 || !/[A-Z]/.test(form.password) || !/[a-z]/.test(form.password) || !/\d/.test(form.password)) return setError('Use 8+ characters with uppercase, lowercase, and a number.');
    try { await signup({ name: form.name, email: form.email, password: form.password }); navigate('/'); } catch (e) { setError(messageFromError(e)); }
  }
  return <div className="auth-wrap"><section className="auth-card"><div className="icon-tile"><UserRound size={20} /></div><p className="eyebrow mt-5">JOIN THE CROWD</p><h1 className="mt-2 text-3xl font-black text-white">Your seat is waiting.</h1><p className="mt-2 text-sm text-slate-400">Create an account and get in on every over.</p><form onSubmit={submit} className="mt-7 space-y-4"><label className="field-label">Full name<div className="input-icon"><UserRound size={17} /><input className="input" autoComplete="name" required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div></label><label className="field-label">Email address<div className="input-icon"><Mail size={17} /><input className="input" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div></label><label className="field-label">Password<div className="input-icon"><LockKeyhole size={17} /><input className="input" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><span className="sr-only">Must contain uppercase, lowercase, and a number.</span></div></label><label className="field-label">Confirm password<div className="input-icon"><LockKeyhole size={17} /><input className="input" type="password" autoComplete="new-password" required value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} /></div></label>{error && <p className="alert-error" role="alert">{error}</p>}<button className="btn-primary w-full justify-center" disabled={loading}>{loading ? 'Creating account…' : 'Create my account'}</button></form><p className="mt-6 text-center text-sm text-slate-500">Already signed up? <Link to="/login" className="font-bold text-emerald-300">Sign in</Link></p></section></div>;
}
