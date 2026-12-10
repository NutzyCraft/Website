import { Handshake, ShieldCheck, Users, Zap } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';

export function AboutPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-6 pt-14 pb-16">
        <div className="mb-12 text-center">
          <h1 className="font-heading text-4xl font-extrabold sm:text-5xl">
            About <span className="gradient-text">Nutzy Craft</span>
          </h1>
          <p className="mt-4 text-base text-text-muted">
            We are Sri Lanka’s first dedicated freelance ecosystem, bridging the gap between exceptional local talent and
            global businesses.
          </p>
        </div>

        <div className="glass-card space-y-6 p-8 sm:p-10">
          <div>
            <h2 className="font-heading text-2xl font-extrabold">Our Story</h2>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              Nutzy Craft began with a realization: Sri Lanka is teeming with exceptional digital talent—developers,
              designers, and creative minds who are just as skilled as their global counterparts. Yet, for too long,
              these professionals have struggled with fragmented opportunities, unreliable payments, and a lack of a
              unified platform that truly represents their value.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-text-muted">
              Nutzy Craft was built to close this gap. We are Sri Lanka&apos;s premier managed digital services agency,
              ensuring that every line of code and every pixel of design meets a standard of excellence before it reaches
              the client.
            </p>
          </div>

          <div>
            <h2 className="font-heading text-2xl font-extrabold">Our Mission</h2>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              To democratize access to high-quality digital work for Sri Lankan businesses while elevating local talent
              to the global stage.
            </p>
          </div>

          <div>
            <h2 className="font-heading text-2xl font-extrabold">Our Vision</h2>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              We envision a future where a developer in Galle or a designer in Jaffna can seamlessly collaborate with
              top-tier enterprises in Colombo and beyond, supported by clear contracts, milestone payments, and managed
              delivery.
            </p>
          </div>
        </div>

        <h2 className="mt-14 mb-6 text-center font-heading text-2xl font-extrabold">Why We Are Different</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="glass-card p-6">
            <ShieldCheck className="mb-3 h-8 w-8 text-primary" />
            <h3 className="font-heading text-lg font-extrabold">Beyond Matching</h3>
            <p className="mt-1.5 text-sm text-text-muted">
              Our team monitors project milestones to ensure deadlines are met and quality is maintained.
            </p>
          </div>
          <div className="glass-card p-6">
            <Handshake className="mb-3 h-8 w-8 text-secondary" />
            <h3 className="font-heading text-lg font-extrabold">Cultural Context</h3>
            <p className="mt-1.5 text-sm text-text-muted">
              We understand the nuances of the Sri Lankan business environment, making communication effortless.
            </p>
          </div>
          <div className="glass-card p-6">
            <Zap className="mb-3 h-8 w-8 text-pink-600" />
            <h3 className="font-heading text-lg font-extrabold">The Trust Architecture</h3>
            <p className="mt-1.5 text-sm text-text-muted">
              Clients contract directly with Nutzycraft Pvt Ltd. All payments flow to us, and we manage quality,
              compliance, and timely delivery end to end.
            </p>
          </div>
          <div className="glass-card p-6">
            <Users className="mb-3 h-8 w-8 text-lime-600" />
            <h3 className="font-heading text-lg font-extrabold">Community First</h3>
            <p className="mt-1.5 text-sm text-text-muted">
              We invest in upskilling our freelancer pool through workshops, verification, and structured project specs.
            </p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
