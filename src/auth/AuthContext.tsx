import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, SESSION_EXPIRED_EVENT, tokenStore } from '../api/http';
import type { LoginResponse, Role, UserDto } from '../api/types';
import { demoLogin, demoMe, isDemoMode } from '../api/demo';

interface AuthState {
  user: UserDto | null;
  ready: boolean;
  login: (userName: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(() => {
    tokenStore.set(null);
    setUser(null);
  }, []);

  // Restore the session from a stored token; an invalid or expired token is dropped.
  useEffect(() => {
    if (isDemoMode) {
      setUser(demoMe());
      setReady(true);
      return;
    }
    if (!tokenStore.get()) {
      setReady(true);
      return;
    }
    api<UserDto>('/auth/me')
      .then(setUser)
      .catch(() => tokenStore.set(null))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const login = useCallback(async (userName: string, password: string) => {
    if (isDemoMode) {
      const demoUser = demoLogin(userName, password);
      tokenStore.set(`demo-${demoUser.id}`);
      setUser(demoUser);
      return;
    }
    const res = await api<LoginResponse>('/auth/login', 'POST', { userName, password });
    tokenStore.set(res.token);
    setUser(res.user);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      ready,
      login,
      logout,
      hasRole: (...roles) => !!user && user.roles.some((r) => roles.includes(r as Role)),
    }),
    [user, ready, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
