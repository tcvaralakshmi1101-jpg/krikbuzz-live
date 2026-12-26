import { useState } from 'react';
import { CircleDot, CircleUserRound, Menu, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = [
  ['/', 'Home'], ['/live', 'Live Match'], ['/predictions', 'Predictions'], ['/leaderboard', 'Leaderboard'],
  ['/chat', 'Fan Chat'], ['/ask', 'Ask the Match'],
];
export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const navClass = ({ isActive }) => `rounded-full px-3 py-2 text-sm transition ${isActive ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'}`;
  function leave() { logout(); setOpen(false); navigate('/'); }
  return <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl">
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
      <Link to="/" className="flex shrink-0 items-center gap-2 text-white" onClick={() => setOpen(false)}>
        <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-emerald-400 text-slate-950"><CircleDot size={20} /><span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse rounded-full border-2 border-slate-950 bg-rose-400" /></span>
        <span className="text-lg font-black tracking-tight">krikbuzz<span className="text-emerald-400">.</span></span>
      </Link>
      <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
        {links.map(([to, label]) => <NavLink key={to} to={to} className={navClass} end={to === '/'}>{label === 'Live Match' && <span className="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-400" />}{label}</NavLink>)}
      </nav>
      <div className="hidden items-center gap-2 lg:flex">
        {user ? <><Link to="/profile" className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-2 text-sm text-slate-200"><CircleUserRound size={16} />{user.name}</Link>{user.role === 'admin' && <Link className="btn-muted" to="/admin">Admin</Link>}<button className="btn-muted" onClick={leave}>Logout</button></>
          : <><Link className="btn-muted" to="/login">Login</Link><Link className="btn-primary" to="/signup">Join free</Link></>}
      </div>
      <button className="rounded-lg p-2 text-slate-300 lg:hidden" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>{open ? <X /> : <Menu />}</button>
    </div>
    {open && <nav className="grid gap-1 border-t border-slate-800 px-4 py-4 lg:hidden" aria-label="Mobile navigation">
      {links.map(([to, label]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className={navClass}>{label}</NavLink>)}
      {user ? <><Link className="mobile-link" to="/profile" onClick={() => setOpen(false)}>Profile · {user.name}</Link>{user.role === 'admin' && <Link className="mobile-link" to="/admin" onClick={() => setOpen(false)}>Admin dashboard</Link>}<button className="mobile-link text-left" onClick={leave}>Logout</button></> : <><Link className="mobile-link" to="/login" onClick={() => setOpen(false)}>Login</Link><Link className="mobile-link" to="/signup" onClick={() => setOpen(false)}>Create account</Link></>}
    </nav>}
  </header>;
}
