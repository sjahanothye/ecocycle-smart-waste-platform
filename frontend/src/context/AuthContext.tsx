'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { apiFetch, clearCachedToken } from '@/lib/api';
import type { AppUser } from '@/lib/types';

interface AuthContextValue {
  user: AppUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  refreshUser: () => Promise<AppUser | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  refreshUser: async () => null,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: sessionData, isPending: sessionPending } = authClient.useSession();
  const [user, setUser] = useState<AppUser | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<AppUser | null> => {
    try {
      const res = await apiFetch<{ success: boolean; data: AppUser }>(
        '/api/profile',
        { authRequired: true }
      );
      setUser(res.data);
      return res.data;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (sessionPending) return;

    if (!sessionData?.user) {
      clearCachedToken();
      setUser(null);
      setProfileLoading(false);
      return;
    }

    let cancelled = false;
    setProfileLoading(true);
    refreshUser().finally(() => {
      if (!cancelled) setProfileLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [sessionData?.user?.id, sessionPending, refreshUser]);

  const logout = useCallback(async () => {
    clearCachedToken();
    try {
      await authClient.signOut();
    } finally {
      setUser(null);
      router.push('/login');
      router.refresh();
    }
  }, [router]);

  const isLoading = sessionPending || profileLoading;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
