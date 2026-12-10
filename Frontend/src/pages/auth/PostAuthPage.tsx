import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { roleHomePath, useAuth } from '../../context/AuthContext';

export function PostAuthPage() {
  const { isLoaded, isSignedIn, syncWithBackend } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const portal = searchParams.get('portal');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      navigate('/login', { replace: true });
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await syncWithBackend(null);
        if (cancelled) return;

        if (portal) {
          const expected = portal.toUpperCase() === 'CLIENT' ? 'CLIENT' : 'FREELANCER';
          if (res.role !== expected && res.role !== 'ADMIN') {
            setError(`This account is registered as a ${res.role}. Redirecting to the right portal...`);
            setTimeout(() => {
              if (!cancelled) {
                navigate(expected === 'CLIENT' ? '/login/freelancer' : '/login/client', { replace: true });
              }
            }, 2200);
            return;
          }
        }

        navigate(roleHomePath(res.role), { replace: true });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to complete sign-in. Please try again.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, portal, navigate, syncWithBackend]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass-card w-full max-w-md p-10 text-center">
        {!error && <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-primary" />}
        <p className="font-heading text-lg font-extrabold text-text-main">
          {error ? 'Something went wrong.' : 'Completing your sign-in...'}
        </p>
        {error && (
          <>
            <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</div>
            <Link to="/logout" className="mt-4 inline-block text-xs font-bold text-primary hover:underline">
              Sign out &amp; try another account
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
