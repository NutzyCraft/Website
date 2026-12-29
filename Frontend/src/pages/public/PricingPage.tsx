import { Link } from 'react-router-dom';
import { Building2, Check, Lock, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';

export function PricingPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-16">
        <div className="mb-10 text-center">
          <h1 className="font-heading text-4xl font-extrabold sm:text-5xl">
            Simple <span className="gradient-text">Pricing</span>
          </h1>
          <p className="mt-3 text-base text-fg-muted">Transparent models to help you scale.</p>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-fg-secondary">
            NutzyCraft operates as a <strong>digital services agency</strong> with transparent pricing for both our
            clients and our subcontractor network.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="glass-card flex flex-col border-t-4 border-t-brand-secondary p-7">
            <span className="mb-3 w-fit rounded-full bg-info-100 px-3 py-1 text-xs font-bold text-info-800">
              FOR CLIENTS
            </span>
            <h3 className="text-center font-heading text-xl font-extrabold">Transparent Project Pricing</h3>
            <div className="my-5 text-center font-heading text-5xl font-extrabold text-brand">
              0%<span className="text-base font-normal text-fg-subtle"> client fees</span>
            </div>
            <p className="mb-6 text-center text-sm text-fg-muted">
              You pay exactly the quoted milestone price. No hidden checkout fees.
            </p>
            <ul className="mb-6 flex-1 space-y-3 text-sm">
              {[
                'What you quote is what you pay',
                'Payments via direct LKR bank transfer',
                'Contract directly with Nutzycraft Pvt Ltd',
                'Full IP transfer upon milestone approval',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className="rounded-full border-2 border-brand py-2.5 text-center font-heading text-sm font-bold text-fg hover:bg-brand hover:text-on-brand"
            >
              Post a Project
            </Link>
          </div>

          <div className="glass-card relative flex flex-col border-t-4 border-t-brand p-7 shadow-xl">
            <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-brand px-4 py-1 text-xs font-extrabold text-on-brand">
              MOST POPULAR
            </span>
            <h3 className="mt-2 text-center font-heading text-xl font-extrabold">Managed Projects</h3>
            <div className="my-5 text-center font-heading text-4xl font-extrabold text-fg">Custom</div>
            <p className="mb-6 text-center text-sm text-fg-muted">
              For end-to-end development with full agency oversight.
            </p>
            <ul className="mb-6 flex-1 space-y-3 text-sm">
              {['Dedicated Project Manager', 'Quality Assurance (QA)', 'Milestone-Based Delivery', 'Full IP Transfer'].map(
                (line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span>{line}</span>
                  </li>
                )
              )}
            </ul>
            <Link
              to="/contact"
              className="rounded-full bg-brand py-2.5 text-center font-heading text-sm font-bold text-on-brand hover:bg-brand-strong"
            >
              Get a Quote
            </Link>
          </div>

          <div className="glass-card flex flex-col border-t-4 border-t-tag-lime-600 p-7">
            <span className="mb-3 w-fit rounded-full bg-tag-lime-100 px-3 py-1 text-xs font-bold text-tag-lime-800">
              FOR SUBCONTRACTORS
            </span>
            <h3 className="text-center font-heading text-xl font-extrabold">Industry-Leading Rates</h3>
            <div className="my-5 text-center font-heading text-5xl font-extrabold text-tag-lime-600">
              90%+<span className="text-base font-normal text-fg-subtle"> milestone rate</span>
            </div>
            <p className="mb-6 text-center text-sm text-fg-muted">
              We handle client acquisition, contracts, and payments so you focus on craft.
            </p>
            <ul className="mb-6 flex-1 space-y-3 text-sm">
              {[
                'Direct manual bank transfer payouts',
                'Transparent earnings dashboard',
                'Request Payout once milestones are funded',
                'Dedicated agency support',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-tag-lime-600" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className="rounded-full border-2 border-tag-lime-600 py-2.5 text-center font-heading text-sm font-bold text-tag-lime-700 hover:bg-tag-lime-600 hover:text-on-brand"
            >
              Join as Subcontractor
            </Link>
          </div>
        </div>

        <div className="glass-card mt-12 p-8 text-center">
          <h3 className="font-heading text-xl font-extrabold">Why No Hidden Fees?</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-fg-muted">
            NutzyCraft quotes a fixed project price and manages delivery ourselves—no split fees or surprise checkout
            add-ons.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-6 text-sm font-bold text-brand">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" /> Regulated by Sri Lankan Law
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-4 w-4" /> Nutzycraft Pvt Ltd
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-4 w-4" /> Admin-Verified Bank Transfers
            </span>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
