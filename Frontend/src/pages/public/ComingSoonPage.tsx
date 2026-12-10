import { Link } from 'react-router-dom';
import { Rocket } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';

export function ComingSoonPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-3xl px-6 py-20 text-center">
        <div className="glass-card p-10 sm:p-14">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Rocket className="h-8 w-8" />
          </div>
          <h1 className="font-heading text-3xl font-extrabold sm:text-4xl">Something Amazing is Coming</h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-text-muted">
            We are building a revolutionary platform to connect businesses with top-tier talent.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/" className="rounded-full bg-primary px-6 py-2.5 font-heading text-sm font-bold text-white">
              Back to Home
            </Link>
            <Link
              to="/contact"
              className="rounded-full border-2 border-primary px-6 py-2.5 font-heading text-sm font-bold text-text-main"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
