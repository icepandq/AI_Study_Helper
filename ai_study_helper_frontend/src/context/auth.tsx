import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, setAuthToken, setUnauthorizedHandler } from '@/lib/api';
import { clearToken, loadToken, saveToken } from '@/lib/token-storage';

type User = { id: number; name: string; email: string };

type AuthContextValue = {
  token: string | null;
  user: User | null;
  loading: boolean; // true while restoring a saved session at startup
  signIn: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    await clearToken();
  }, []);

  const startSession = useCallback(async (newToken: string, newUser: User) => {
    setAuthToken(newToken);
    await saveToken(newToken);
    setUser(newUser);
    setToken(newToken);
  }, []);

  // Restore a saved session and verify it is still valid.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clearSession();
    });

    (async () => {
      const saved = await loadToken();
      if (saved) {
        setAuthToken(saved);
        try {
          const { data } = await api.get<{ user: User }>('/user');
          setUser(data.user);
          setToken(saved);
        } catch {
          await clearSession();
        }
      }
      setLoading(false);
    })();

    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data } = await api.post<{ token: string; user: User }>('/login', { email, password });
      await startSession(data.token, data.user);
    },
    [startSession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const { data } = await api.post<{ token: string; user: User }>('/register', { name, email, password });
      await startSession(data.token, data.user);
    },
    [startSession],
  );

  const signOut = useCallback(async () => {
    try {
      await api.post('/logout'); // revoke the token on the server
    } catch {
      // Even if the request fails, always sign out locally.
    }
    await clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({ token, user, loading, signIn, register, signOut }),
    [token, user, loading, signIn, register, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
