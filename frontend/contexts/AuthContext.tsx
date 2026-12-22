'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { SESSION_EXPIRED } from '@/lib/api';
import type { AuthResponse, Role } from '@/lib/types';

interface AuthState {
  token: string | null;
  userId: number | null;
  email: string | null;
  fullName: string | null;
  role: Role | null;
}

interface AuthContextValue extends AuthState {
  login: (data: AuthResponse) => void;
  logout: () => void;
  isAuthenticated: boolean;
  /** true once localStorage has been read — avoids flashing "sign in" walls on first render */
  authLoaded: boolean;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    token: null, userId: null, email: null, fullName: null, role: null,
  });
  const [authLoaded, setAuthLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('auth');
    if (stored) setState(JSON.parse(stored));
    setAuthLoaded(true);
  }, []);

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED, logout);
    return () => window.removeEventListener(SESSION_EXPIRED, logout);
  }, []);

  function login(data: AuthResponse) {
    const s: AuthState = { token: data.token, userId: data.userId, email: data.email, fullName: data.fullName, role: data.role };
    localStorage.setItem('auth', JSON.stringify(s));
    localStorage.setItem('token', data.token);
    setState(s);
  }

  function logout() {
    localStorage.removeItem('auth');
    localStorage.removeItem('token');
    setState({ token: null, userId: null, email: null, fullName: null, role: null });
  }

  return (
    <AuthContext.Provider value={{
      ...state,
      isAuthenticated: !!state.token,
      authLoaded,
      hasRole: (...roles) => !!state.role && roles.includes(state.role),
      login,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
