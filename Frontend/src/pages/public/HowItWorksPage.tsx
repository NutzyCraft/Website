import {
  Briefcase,
  ClipboardCheck,
  Code2,
  FileEdit,
  Handshake,
  LineChart,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';

const CLIENT_STEPS = [
  {
    num: '01',
    title: 'Submit Project Requirements',
    desc: 'Post a job with your specific needs, timeline, and budget. Our guided forms make this easy.',
    icon: FileEdit,
  },
  {
    num: '02',
    title: 'Review & Plan',
    desc: 'NutzyCraft reviews your request and helps organize a clear roadmap and milestone plan.',
    icon: ClipboardCheck,
  },
  {
    num: '03',
    title: 'Assign Freelancers',
    desc: 'Connect with verified experts or let us assign a dedicated team for enterprise needs.',
    icon: Users,
  },
  {
    num: '04',
    title: 'Project Execution',
    desc: 'Monitor progress via your dashboard, communicate directly, and track milestones in real time.',
    icon: LineChart,
  },
  {
    num: '05',
    title: 'Quality Check & Delivery',
    desc: 'We verify the output against your requirements. Funds are released upon milestone approval.',
    icon: Handshake,
  },
];

const FREELANCER_STEPS = [
  { title: '1. Apply & Verify', desc: 'Create your profile and complete verification.', icon: UserPlus },
  { title: '2. Get Matched', desc: 'Browse open projects and submit proposals.', icon: Briefcase },
  { title: '3. Deliver Quality', desc: 'Work with structured guidance and clear specs.', icon: Code2 },
  { title: '4. Get Paid', desc: 'Enjoy secure, on-time payouts to your bank account.', icon: Wallet },
];

export function HowItWorksPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-6 pt-14 pb-16">
        <div className="mb-12 text-center">
          <h1 className="font-heading text-4xl font-extrabold sm:text-5xl">
            How It <span className="gradient-text">Works</span>
          </h1>
          <p className="mt-3 text-base text-text-muted">Simple, secure, and transparent processing for everyone.</p>
        </div>

        <div className="mb-8 text-center">
          <h2 className="font-heading text-2xl font-extrabold">For Clients</h2>
          <p className="text-sm text-text-muted">Hire with confidence in 5 simple steps.</p>
        </div>

        <div className="space-y-5">
          {CLIENT_STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="glass-card flex flex-col items-center justify-between gap-6 p-6 sm:flex-row">
                <div>
                  <span className="font-heading text-xs font-extrabold tracking-widest text-primary">STEP {s.num}</span>
                  <h3 className="mt-1 font-heading text-xl font-extrabold">{s.title}</h3>
                  <p className="mt-1 text-sm text-text-muted">{s.desc}</p>
                </div>
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                  <Icon className="h-8 w-8" />
                </div>
              </div>
            );
          })}
        </div>

        <div className="my-14 h-px bg-stone-200" />

        <div className="mb-8 text-center">
          <h2 className="font-heading text-2xl font-extrabold">For Freelancers</h2>
          <p className="text-sm text-text-muted">Build your career on your terms.</p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FREELANCER_STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="glass-card p-6 text-center">
                <Icon className="mx-auto mb-3 h-8 w-8 text-primary" />
                <h3 className="font-heading text-lg font-extrabold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-text-muted">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
}
