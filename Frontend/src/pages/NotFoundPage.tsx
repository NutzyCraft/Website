import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';

export function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="min-h-[65vh] flex items-center justify-center px-4 py-16">
        <div className="glass-panel p-10 max-w-md w-full text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-brand-strong/15 text-brand-strong flex items-center justify-center mx-auto">
            <Compass className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-widest text-brand-strong">404 Error</p>
            <h1 className="text-3xl font-extrabold text-fg-strong">Page Not Found</h1>
            <p className="text-sm text-fg/70 leading-relaxed">
              The page you are looking for doesn&apos;t exist or has moved to a new route in Nutzy Craft.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover"
            >
              <Home className="w-4 h-4" /> Go Home
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-line-warm/20 bg-surface/80 text-sm font-bold text-fg-strong hover:bg-surface"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
