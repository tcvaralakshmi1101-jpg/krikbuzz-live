import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import LiveMatch from './pages/LiveMatch';
import Predictions from './pages/Predictions';
import LeaderboardPage from './pages/LeaderboardPage';
import ChatPage from './pages/ChatPage';
import AskMatchPage from './pages/AskMatchPage';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';

function MissingPage() {
  return <section className="panel mx-auto max-w-xl text-center"><p className="eyebrow">NOT OUT, JUST NOT FOUND</p><h1 className="mt-3 text-3xl font-black text-white">That page is off the pitch.</h1><Link className="btn-primary mt-6" to="/">Back to home</Link></section>;
}
function App() {
  return <div className="min-h-screen bg-slate-950 text-slate-100"><Navbar /><main className="mx-auto min-h-[calc(100vh-160px)] max-w-7xl px-4 py-8 sm:px-6 sm:py-10"><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />
    <Route path="/signup" element={<Signup />} />
    <Route path="/live" element={<LiveMatch />} />
    <Route path="/predictions" element={<ProtectedRoute><Predictions /></ProtectedRoute>} />
    <Route path="/leaderboard" element={<LeaderboardPage />} />
    <Route path="/chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
    <Route path="/ask" element={<AskMatchPage />} />
    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute admin><AdminDashboard /></ProtectedRoute>} />
    <Route path="*" element={<MissingPage />} />
  </Routes></main><Footer /></div>;
}
export default App;
