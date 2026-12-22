import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, clearToken, getToken, setToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(getToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!token) {
        if (mounted) { setUser(null); setLoading(false); }
        return;
      }
      try {
        const me = await apiRequest('/api/auth/me', { token });
        if (mounted) setUser(me);
      } catch {
        clearToken();
        if (mounted) { setTokenState(null); setUser(null); }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [token]);

  const value = useMemo(() => ({
    token,
    user,
    loading,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    async login(email, password) {
      const data = await apiRequest('/api/auth/login', { method: 'POST', body: { email, password } });
      setToken(data.token);
      setTokenState(data.token);
      setUser(data.user);
      return data.user;
    },
    async signup(name, email, password) {
      const data = await apiRequest('/api/auth/signup', { method: 'POST', body: { name, email, password } });
      setToken(data.token);
      setTokenState(data.token);
      setUser(data.user);
      return data.user;
    },
    logout() {
      clearToken();
      setTokenState(null);
      setUser(null);
    },
    refreshUser: async () => {
      if (!token) return null;
      const me = await apiRequest('/api/auth/me', { token });
      setUser(me);
      return me;
    }
  }), [token, user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
