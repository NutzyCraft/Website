import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Code2,
  Cpu,
  Globe,
  PenTool,
  Server,
  ShieldCheck,
  Smartphone,
  UserPlus,
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';

const SERVICES = [
  { title: 'Web Development', desc: 'High-performance websites and web applications.', icon: Globe, color: 'bg-sky-100 text-sky-600' },
  { title: 'Mobile App Development', desc: 'iOS and Android apps built for user engagement.', icon: Smartphone, color: 'bg-purple-100 text-purple-600' },
  { title: 'UI / UX Design', desc: 'Intuitive designs that users love.', icon: PenTool, color: 'bg-pink-100 text-pink-600' },
  { title: 'Software & Systems', desc: 'Robust enterprise software solutions.', icon: Code2, color: 'bg-amber-100 text-amber-600' },
  { title: 'API & Backend', desc: 'Scalable server-side architecture.', icon: Server, color: 'bg-emerald-100 text-emerald-600' },
  { title: 'Custom IT Solutions', desc: 'Tailored technology for unique needs.', icon: Cpu, color: 'bg-sky-100 text-sky-600' },
];

const STEPS = [
  { num: '01', title: 'Post a Job', desc: 'Tell us your project requirements.' },
  { num: '02', title: 'Get Matched', desc: 'We assign skilled freelancers or teams.' },
  { num: '03', title: 'Work & Monitor', desc: 'Track progress with our secure dashboard.' },
  { num: '04', title: 'Pay Securely', desc: 'Release funds upon quality approval.' },
];

export function HomePage() {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 text-center">
        <div className="mx-auto max-w-3xl">
          <span className="inline-block rounded-full border border-primary/40 bg-white/80 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-text-main shadow-xs">
            🚀 The Future of Work is Here
          </span>
          <h1 className="mt-6 font-heading text-4xl font-extrabold leading-tight sm:text-5xl md:text-6xl">
            Connecting Businesses with <span className="gradient-text">Skilled IT Freelancers</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-text-muted sm:text-lg">
            NutzyCraft is Sri Lanka’s first smart ecosystem connecting you with verified expert developers, designers,
            and tech talent. Scale your business with quality assurance and secure workflows.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/login"
              className="inline-flex items-center gap-2.5 rounded-full bg-primary px-7 py-3.5 font-heading text-base font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-primary-dark"
            >
              Hire Talent <Briefcase className="h-5 w-5" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2.5 rounded-full border-2 border-primary bg-white/80 px-7 py-3.5 font-heading text-base font-bold text-text-main transition hover:bg-primary hover:text-white"
            >
              Join as a Freelancer <UserPlus className="h-5 w-5" />
            </Link>
          </div>

          <div className="glass-panel mx-auto mt-12 grid max-w-xl grid-cols-3 divide-x divide-stone-200 rounded-3xl px-6 py-5 shadow-md">
            <div>
              <div className="font-heading text-lg font-extrabold text-text-main">Managed</div>
              <div className="text-xs font-semibold text-text-muted">Projects</div>
            </div>
            <div>
              <div className="font-heading text-lg font-extrabold text-text-main">Quality</div>
              <div className="text-xs font-semibold text-text-muted">Assurance</div>
            </div>
            <div>
              <div className="font-heading text-lg font-extrabold text-text-main">Secure</div>
              <div className="text-xs font-semibold text-text-muted">Workflow</div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="mb-10 text-center">
          <h2 className="font-heading text-3xl font-extrabold sm:text-4xl">
            Our <span className="gradient-text">Services</span>
          </h2>
          <p className="mt-2 text-text-muted">Comprehensive IT solutions tailored for your success.</p>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="glass-card flex flex-col p-7 transition hover:-translate-y-1 hover:shadow-lg">
                <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${s.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-heading text-xl font-extrabold">{s.title}</h3>
                <p className="mt-2 flex-1 text-sm text-text-muted">{s.desc}</p>
                <Link to="/services" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
                  Learn More <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
        <div className="mt-10 text-center">
          <Link
            to="/services"
            className="inline-block rounded-full border-2 border-secondary bg-white px-7 py-2.5 font-heading text-sm font-bold text-text-main transition hover:bg-secondary hover:text-white"
          >
            View All Services
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="mb-10 text-center">
          <h2 className="font-heading text-3xl font-extrabold sm:text-4xl">
            How It <span className="gradient-text">Works</span>
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <div key={step.num} className="glass-card p-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary font-heading text-lg font-extrabold text-white">
                {step.num}
              </div>
              <h4 className="font-heading text-lg font-bold">{step.title}</h4>
              <p className="mt-1 text-sm text-text-muted">{step.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link
            to="/how-it-works"
            className="inline-block rounded-full border-2 border-secondary bg-white px-7 py-2.5 font-heading text-sm font-bold text-text-main transition hover:bg-secondary hover:text-white"
          >
            See Full Process
          </Link>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-white/85 py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-10 text-center">
            <h2 className="font-heading text-3xl font-extrabold sm:text-4xl">
              What People <span className="gradient-text">Say</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="glass-card p-7">
              <p className="mb-4 text-sm italic text-stone-600">
                "NutzyCraft helped us find the perfect developer for our startup app. The process was seamless and secure."
              </p>
              <h4 className="font-heading font-bold text-primary">Kumudesh Sathsara</h4>
              <span className="text-xs text-stone-400">Startup Founder</span>
            </div>
            <div className="glass-card p-7">
              <p className="mb-4 text-sm italic text-stone-600">
                "As a freelancer, I love the managed project flow. Payments are always on time and specs are clear."
              </p>
              <h4 className="font-heading font-bold text-primary">Sayura Thejan</h4>
              <span className="text-xs text-stone-400">Web Developer</span>
            </div>
            <div className="glass-card p-7">
              <p className="mb-4 text-sm italic text-stone-600">
                "The quality assurance is a game changer. We didn't have to worry about code quality at all."
              </p>
              <h4 className="font-heading font-bold text-primary">IdeaTech Pvt Ltd</h4>
              <span className="text-xs text-stone-400">Client</span>
            </div>
          </div>
        </div>
      </section>

      {/* Split CTA */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="glass-card p-8 text-center">
            <ShieldCheck className="mx-auto mb-3 h-9 w-9 text-secondary" />
            <h3 className="font-heading text-2xl font-extrabold">For Clients</h3>
            <p className="mt-2 mb-6 text-sm text-text-muted">
              Hire faster, safer, and smarter with our vetted network.
            </p>
            <Link
              to="/login"
              className="inline-block rounded-full border-2 border-secondary px-6 py-2.5 font-heading text-sm font-bold text-text-main hover:bg-secondary hover:text-white"
            >
              Start Your Project
            </Link>
          </div>
          <div className="glass-card p-8 text-center">
            <UserPlus className="mx-auto mb-3 h-9 w-9 text-primary" />
            <h3 className="font-heading text-2xl font-extrabold">For Freelancers</h3>
            <p className="mt-2 mb-6 text-sm text-text-muted">
              Earn, grow, and scale your career with premium projects.
            </p>
            <Link
              to="/register"
              className="inline-block rounded-full bg-primary px-6 py-2.5 font-heading text-sm font-bold text-white hover:bg-primary-dark"
            >
              Join as Expert
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
