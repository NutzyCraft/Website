import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CloudMoon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../../components/shared/ThemeToggle';

export function LogoutPage() {
  const { signOut } = useAuth();

  useEffect(() => {
    signOut().catch(() => {});
  }, [signOut]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <ThemeToggle className="fixed right-4 top-4 z-50 shadow-md" />
      <div className="glass-card w-full max-w-sm p-10 text-center">
        <CloudMoon className="mx-auto mb-4 h-14 w-14 text-brand" />
        <h1 className="font-heading text-2xl font-extrabold">See you soon!</h1>
        <p className="mt-2 mb-6 text-sm text-fg-muted">You have been successfully logged out.</p>
        <div className="flex flex-col gap-3">
          <Link to="/login" className="rounded-full bg-brand py-2.5 font-heading text-sm font-bold text-on-brand">
            Log In Again
          </Link>
          <Link to="/" className="text-sm font-bold text-fg-muted hover:text-brand">
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
