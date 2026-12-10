import { useState } from 'react';
import { SignUp } from '@clerk/clerk-react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { useAuth } from '../../context/AuthContext';

export function RegisterPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role')?.toUpperCase();
  const [role, setRole] = useState<'CLIENT' | 'FREELANCER' | ''>(
    initialRole === 'CLIENT' || initialRole === 'FREELANCER' ? initialRole : ''
  );

  if (isLoaded && isSignedIn) {
    return <Navigate to="/post-auth" replace />;
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-lg px-6 py-12">
        <div className="glass-card p-6 sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="font-heading text-2xl font-extrabold">Create Your Account</h1>
            <p className="mt-1 text-sm text-text-muted">Join Sri Lanka&apos;s smart freelance ecosystem</p>
          </div>

          <div className="mb-6">
            <label className="mb-2 block text-sm font-bold text-text-main">I want to join as a...</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'CLIENT' | 'FREELANCER' | '')}
              className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold outline-none focus:border-primary"
            >
              <option value="" disabled>
                Select your role
              </option>
              <option value="CLIENT">Client (I want to hire talent)</option>
              <option value="FREELANCER">Freelancer (I want to find work)</option>
            </select>
          </div>

          {!role ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center text-sm font-semibold text-amber-800">
              Please select whether you want to hire or work as a freelancer to continue.
            </div>
          ) : (
            <div className="flex justify-center">
              <SignUp
                key={role}
                routing="path"
                path="/register"
                unsafeMetadata={{ role }}
                forceRedirectUrl="/post-signup"
                fallbackRedirectUrl="/post-signup"
                signInUrl="/login"
              />
            </div>
          )}

          <div className="mt-6 space-y-2 text-center text-sm">
            <p>
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-primary hover:underline">
                Log In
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
