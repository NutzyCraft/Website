import { useEffect, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { roleHomePath, useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../../components/shared/ThemeToggle';

export function PostSignupPage() {
  const { isLoaded, isSignedIn, syncWithBackend } = useAuth();
  const { user } = useUser();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      navigate('/register', { replace: true });
      return;
    }

    const role = (user?.unsafeMetadata?.role as string | undefined) || null;
    if (!role) {
      setError('No role was selected during sign-up. Please register again or contact support.');
      return;
    }

    let cancelled = false;
    syncWithBackend(role)
      .then((res) => {
        if (!cancelled) navigate(roleHomePath(res.role), { replace: true });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to finish setting up your account.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, user, navigate, syncWithBackend]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <ThemeToggle className="fixed right-4 top-4 z-50 shadow-md" />
      <div className="glass-card w-full max-w-md p-10 text-center">
        {!error && <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-brand" />}
        <p className="font-heading text-lg font-extrabold text-fg">
          {error ? 'Something went wrong.' : 'Setting up your account...'}
        </p>
        {error && (
          <>
            <div className="mt-4 rounded-xl bg-danger-50 px-4 py-3 text-sm font-semibold text-danger-600">{error}</div>
            <Link to="/logout" className="mt-4 inline-block text-xs font-bold text-brand hover:underline">
              Sign out &amp; start over
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
