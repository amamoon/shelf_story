import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { gql, tokenStore, USER_FIELDS, type User } from './api';

interface AuthState {
  user: User | null;
  loading: boolean;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => tokenStore.get() !== null);

  // On first load, if a token is saved, ask the gateway who it belongs to.
  useEffect(() => {
    if (!tokenStore.get()) return;
    gql<{ me: User }>(`query Me { me { ${USER_FIELDS} } }`)
      .then(({ me }) => setUser(me))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback((token: string, next: User) => {
    tokenStore.set(token);
    setUser(next);
  }, []);

  const signOut = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, loading, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
