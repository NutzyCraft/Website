import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { roleHomePath, useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/api';

export function RoleGuard({
  requiredRole,
  children,
}: {
  requiredRole: UserRole;
  children: React.ReactNode;
}) {
  const { isLoaded, isSignedIn, backendUser, syncWithBackend, syncError } = useAuth();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setChecked(true);
      return;
    }
    if (backendUser) {
      setChecked(true);
      return;
    }

    let cancelled = false;
    syncWithBackend(null)
      .catch(() => {
        // handled via syncError
      })
      .finally(() => {
        if (!cancelled) setChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, backendUser, syncWithBackend]);

  if (!isLoaded || !checked || (isSignedIn && !backendUser && !syncError)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-bg-dashboard text-text-main">
        <Loader2 className="h-9 w-9 animate-spin text-primary" />
        <p className="text-sm font-semibold text-text-muted">Verifying your session...</p>
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/login" replace />;
  }

  if (syncError || !backendUser) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="glass-card max-w-md p-8 text-center">
          <h2 className="mb-2 text-xl font-extrabold text-red-600">Access Restricted</h2>
          <p className="mb-6 text-sm text-text-muted">{syncError || 'Unable to verify your account.'}</p>
          <a
            href="/logout"
            className="inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white"
          >
            Sign Out
          </a>
        </div>
      </div>
    );
  }

  const allowed =
    requiredRole === 'ADMIN'
      ? backendUser.role === 'ADMIN'
      : backendUser.role === requiredRole || backendUser.role === 'ADMIN';

  if (!allowed) {
    return <Navigate to={roleHomePath(backendUser.role)} replace />;
  }

  return <>{children}</>;
}
