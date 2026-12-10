import { Link } from 'react-router-dom';
import { ArrowLeft, Briefcase, Paintbrush } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';

export function LoginPortalPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="glass-card p-8 sm:p-10">
          <div className="mb-8 text-center">
            <h1 className="font-heading text-3xl font-extrabold">Welcome to Nutzy Craft</h1>
            <p className="mt-1 text-sm text-text-muted">Choose your portal to continue</p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Link
              to="/login/freelancer"
              className="group rounded-2xl border-2 border-secondary bg-white p-8 text-center transition hover:-translate-y-1 hover:shadow-lg"
            >
              <Paintbrush className="mx-auto mb-4 h-12 w-12 text-secondary" />
              <h2 className="font-heading text-xl font-extrabold">Freelancer</h2>
              <p className="mt-1.5 text-sm text-text-muted">
                Find jobs, manage projects, and grow your career.
              </p>
            </Link>

            <Link
              to="/login/client"
              className="group rounded-2xl border-2 border-primary bg-white p-8 text-center transition hover:-translate-y-1 hover:shadow-lg"
            >
              <Briefcase className="mx-auto mb-4 h-12 w-12 text-primary" />
              <h2 className="font-heading text-xl font-extrabold">Client</h2>
              <p className="mt-1.5 text-sm text-text-muted">
                Post jobs, hire talent, and manage your business.
              </p>
            </Link>
          </div>

          <div className="mt-8 space-y-2 text-center text-sm">
            <p>
              New here?{' '}
              <Link to="/register" className="font-bold text-primary hover:underline">
                Create an Account
              </Link>
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-text-muted hover:text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Return to Home Page
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
