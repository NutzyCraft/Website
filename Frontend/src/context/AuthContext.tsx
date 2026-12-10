import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth as useClerkAuth, useClerk, useUser } from '@clerk/clerk-react';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch, setTokenGetter } from '../lib/api';
import type { SyncResponse, UserRole } from '../types/api';

interface AuthContextValue {
  isLoaded: boolean;
  isSignedIn: boolean;
  backendUser: SyncResponse | null;
  syncError: string | null;
  isSyncing: boolean;
  clerkEmail: string | null;
  clerkFullName: string | null;
  syncWithBackend: (role?: string | null) => Promise<SyncResponse>;
  signOut: () => Promise<void>;
  getToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function roleHomePath(role: UserRole | string | undefined): string {
  if (role === 'ADMIN') return '/admin/dashboard';
  if (role === 'FREELANCER') return '/freelancer/dashboard';
  if (role === 'CLIENT') return '/client/dashboard';
  return '/login';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useUser();
  const clerk = useClerk();
  const queryClient = useQueryClient();

  const [backendUser, setBackendUser] = useState<SyncResponse | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const safeGetToken = useCallback(async () => {
    try {
      return await getToken();
    } catch {
      return null;
    }
  }, [getToken]);

  useEffect(() => {
    setTokenGetter(safeGetToken);
    return () => setTokenGetter(null);
  }, [safeGetToken]);

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      setBackendUser(null);
      setSyncError(null);
      localStorage.removeItem('loggedInEmail');
      sessionStorage.removeItem('loggedInEmail');
    }
  }, [isLoaded, isSignedIn]);

  const syncWithBackend = useCallback(
    async (role?: string | null): Promise<SyncResponse> => {
      setIsSyncing(true);
      setSyncError(null);
      try {
        const res = await apiFetch<SyncResponse>('/api/auth/sync', {
          method: 'POST',
          body: JSON.stringify({ role: role ?? null }),
        });
        setBackendUser(res);
        if (res.email) {
          localStorage.setItem('loggedInEmail', res.email);
          sessionStorage.setItem('loggedInEmail', res.email);
        }
        return res;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Backend sync failed';
        setSyncError(msg);
        throw err;
      } finally {
        setIsSyncing(false);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    try {
      await clerk.signOut();
    } finally {
      setBackendUser(null);
      setSyncError(null);
      queryClient.clear();
      localStorage.removeItem('loggedInEmail');
      sessionStorage.removeItem('loggedInEmail');
      localStorage.removeItem('pendingEmail');
      localStorage.removeItem('pendingRole');
      localStorage.removeItem('pendingRedirect');
    }
  }, [clerk, queryClient]);

  const clerkEmail = user?.primaryEmailAddress?.emailAddress ?? null;
  const clerkFullName = user?.fullName ?? null;

  return (
    <AuthContext.Provider
      value={{
        isLoaded,
        isSignedIn: Boolean(isSignedIn),
        backendUser,
        syncError,
        isSyncing,
        clerkEmail,
        clerkFullName,
        syncWithBackend,
        signOut,
        getToken: safeGetToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
