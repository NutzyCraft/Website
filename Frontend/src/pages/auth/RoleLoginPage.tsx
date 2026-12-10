import { SignIn } from '@clerk/clerk-react';
import { ArrowLeft } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { useAuth } from '../../context/AuthContext';

export function RoleLoginPage({ portal }: { portal: 'freelancer' | 'client' }) {
  const { isLoaded, isSignedIn } = useAuth();
  const basePath = portal === 'freelancer' ? '/login/freelancer' : '/login/client';
  const redirectUrl = `/post-auth?portal=${portal}`;

  if (isLoaded && isSignedIn) {
    return <Navigate to={redirectUrl} replace />;
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-lg px-6 py-12">
        <div className="glass-card p-6 sm:p-8">
          <div className="mb-6 text-center">
            <span
              className={`inline-block rounded-full px-3.5 py-1 text-xs font-extrabold tracking-wider uppercase ${
                portal === 'freelancer' ? 'bg-secondary/25 text-sky-900' : 'bg-primary/25 text-text-main'
              }`}
            >
              {portal === 'freelancer' ? 'FREELANCER ZONE' : 'CLIENT PORTAL'}
            </span>
            <h1 className="mt-3 font-heading text-2xl font-extrabold">
              {portal === 'freelancer' ? 'Welcome Back, Creator!' : 'Welcome Back, Client!'}
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              {portal === 'freelancer'
                ? 'Login to access your workspace and jobs.'
                : 'Login to manage your projects and talent.'}
            </p>
          </div>

          <div className="flex justify-center">
            <SignIn
              routing="path"
              path={basePath}
              forceRedirectUrl={redirectUrl}
              fallbackRedirectUrl={redirectUrl}
              signUpUrl={`/register?role=${portal}`}
            />
          </div>

          <div className="mt-6 space-y-2 text-center text-sm">
            <p>
              {portal === 'freelancer' ? 'Not a Freelancer? ' : 'Looking for work? '}
              <Link
                to={portal === 'freelancer' ? '/login/client' : '/login/freelancer'}
                className="font-bold text-primary hover:underline"
              >
                {portal === 'freelancer' ? 'Client Login' : 'Freelancer Login'}
              </Link>
            </p>
            <p>
              New here?{' '}
              <Link to={`/register?role=${portal}`} className="font-bold text-primary hover:underline">
                Create an Account
              </Link>
            </p>
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-primary">
              <ArrowLeft className="h-3.5 w-3.5" /> Return to Home Page
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
