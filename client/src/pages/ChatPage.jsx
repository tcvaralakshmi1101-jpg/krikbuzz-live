import { MessageCircle } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import FanChat from '../components/FanChat';
export default function ChatPage() { return <div><PageHeader eyebrow="THE STANDS ARE OPEN" title="Fan Chat" description="Celebrate every boundary with the community. Keep the conversation friendly." action={<span className="live-pill"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /><MessageCircle size={14} /> LIVE CHAT</span>} /><div className="mx-auto max-w-3xl"><FanChat /></div></div>; }
