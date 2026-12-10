import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';

const SERVICE_CATALOG = [
  {
    badge: 'Most Popular',
    title: 'Web Development',
    desc: 'Custom websites, web apps, and CMS solutions.',
    cta: 'Hire Web Developers',
  },
  {
    badge: 'Enterprise',
    title: 'Software & Systems',
    desc: 'Robust desktop applications, internal management systems (ERP, CRM), and complex software architectures.',
    audience: 'Corporations and businesses automating their workflows.',
    cta: 'Hire System Architects',
  },
  {
    badge: 'Creative',
    title: 'UI / UX Design',
    desc: 'User research, wireframing, prototyping, and high-fidelity interface design using Figma and Adobe XD.',
    audience: 'Product owners wanting engaging user experiences.',
    cta: 'Hire Designers',
  },
  {
    badge: 'Mobile',
    title: 'Mobile App Development',
    desc: 'Native and cross-platform mobile applications.',
    cta: 'Hire Mobile Developers',
  },
  {
    badge: 'Backend',
    title: 'API & Backend',
    desc: 'Secure RESTful APIs, SQL/NoSQL database design, and cloud infrastructure setup.',
    audience: 'Apps needing powerful server-side logic and data management.',
    cta: 'Hire Backend Engineers',
  },
  {
    badge: 'Support',
    title: 'Maintenance & Support',
    desc: 'Ongoing bug fixes, security updates, server monitoring, and performance optimization.',
    audience: 'Product owners needing reliability and uptime.',
    cta: 'Get Support',
  },
  {
    badge: 'Specialized',
    title: 'Custom IT Solutions',
    desc: 'IoT integration, AI/ML model deployment, Blockchain, and bespoke technical consulting.',
    audience: 'Innovators pushing the boundaries of technology.',
    cta: 'Consult Experts',
  },
];

export function ServicesPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-16">
        <div className="mb-12 text-center">
          <h1 className="font-heading text-4xl font-extrabold sm:text-5xl">
            Expert <span className="gradient-text">IT Services</span>
          </h1>
          <p className="mt-3 text-base text-text-muted">
            Choose from a wide range of specialized services delivered by verified professionals.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SERVICE_CATALOG.map((item) => (
            <div key={item.title} className="glass-card flex flex-col p-7 transition hover:-translate-y-1">
              <span className="mb-3 w-fit rounded-full bg-primary/20 px-3 py-1 text-xs font-bold text-text-main">
                {item.badge}
              </span>
              <h3 className="font-heading text-xl font-extrabold">{item.title}</h3>
              <p className="mt-2 flex-1 text-sm text-text-muted">{item.desc}</p>
              {item.audience && (
                <p className="mt-3 text-xs text-stone-600">
                  <strong>Who it&apos;s for:</strong> {item.audience}
                </p>
              )}
              <Link
                to="/login"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
              >
                {item.cta} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}
