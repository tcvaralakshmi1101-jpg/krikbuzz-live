import { createContext, useContext, useMemo, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
const savedUser = () => { try { return JSON.parse(localStorage.getItem('krikbuzz-user') || 'null'); } catch { return null; } };
export function AuthProvider({ children }) {
  const [user, setUser] = useState(savedUser);
  const [loading, setLoading] = useState(false);
  async function authenticate(path, payload) {
    setLoading(true);
    try {
      const { data } = await api.post(`/api/auth/${path}`, payload);
      localStorage.setItem('krikbuzz-token', data.token);
      localStorage.setItem('krikbuzz-user', JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    } finally { setLoading(false); }
  }
  const value = useMemo(() => ({
    user, loading,
    login: (payload) => authenticate('login', payload),
    signup: (payload) => authenticate('signup', payload),
    logout: () => { localStorage.removeItem('krikbuzz-token'); localStorage.removeItem('krikbuzz-user'); setUser(null); },
  }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
