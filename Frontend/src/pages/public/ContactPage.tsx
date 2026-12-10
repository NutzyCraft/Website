import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ChevronDown, Clock, Mail } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { apiFetch } from '../../lib/api';

const FAQS = [
  {
    q: 'How do I join as a Freelancer?',
    a: 'Click "Join Now" and select "Freelancer". Complete your profile and verify your identity to start bidding.',
  },
  {
    q: 'Is it free to post a job?',
    a: 'Yes! Posting a job is free for clients. You only pay when funding a milestone or hiring.',
  },
  {
    q: 'What payment methods are supported?',
    a: 'We process payments securely in LKR via PayHere (cards, mobile wallets, and local bank methods).',
  },
];

export function ContactPage() {
  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('general');
  const [message, setMessage] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const contactMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ message?: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ role, name, email, category, message }),
      }),
    onSuccess: (res) => {
      setFeedback({ ok: true, text: res?.message || 'We have received your request.' });
      setRole('');
      setName('');
      setEmail('');
      setMessage('');
    },
    onError: (err) => {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Something went wrong.' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    contactMutation.mutate();
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-16">
        <div className="mb-12 text-center">
          <h1 className="font-heading text-4xl font-extrabold sm:text-5xl">
            Help &amp; <span className="gradient-text">Support</span>
          </h1>
          <p className="mt-3 text-base text-text-muted">For guests, potential clients, and freelancers. We are here to help.</p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <form onSubmit={handleSubmit} className="glass-card space-y-4 p-8">
            <h3 className="font-heading text-xl font-extrabold text-primary">Submit a Request</h3>
            <div>
              <label className="mb-1.5 block text-sm font-bold">I am a...</label>
              <select
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              >
                <option value="" disabled>
                  Select your role
                </option>
                <option value="client">Client / Business</option>
                <option value="freelancer">Freelancer / Talent</option>
                <option value="guest">Guest / Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold">Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold">Subject Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              >
                <option value="general">General Inquiry</option>
                <option value="billing">Billing / Payments</option>
                <option value="technical">Technical Support</option>
                <option value="account">Account Access</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold">Message</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we help you?"
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            {feedback && (
              <p className={`text-center text-sm font-bold ${feedback.ok ? 'text-emerald-600' : 'text-red-600'}`}>
                {feedback.text}
              </p>
            )}
            <button
              type="submit"
              disabled={contactMutation.isPending}
              className="w-full cursor-pointer rounded-full bg-primary py-3 font-heading text-sm font-bold text-white hover:bg-primary-dark disabled:opacity-50"
            >
              {contactMutation.isPending ? 'Sending...' : 'Send Message'}
            </button>
          </form>

          <div className="space-y-6">
            <div>
              <h3 className="font-heading text-xl font-extrabold">Frequently Asked Questions</h3>
              <p className="mb-4 text-sm text-text-muted">Quick answers to common questions.</p>
              <div className="space-y-3">
                {FAQS.map((f, i) => (
                  <div key={f.q} className="glass-card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="flex w-full cursor-pointer items-center justify-between px-5 py-3.5 text-left text-sm font-bold"
                    >
                      <span>{f.q}</span>
                      <ChevronDown className={`h-4 w-4 transition ${openFaq === i ? 'rotate-180' : ''}`} />
                    </button>
                    {openFaq === i && (
                      <div className="border-t border-stone-100 px-5 py-3 text-sm text-text-muted">{f.a}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card flex items-center gap-4 p-5">
              <Mail className="h-6 w-6 text-primary" />
              <div>
                <div className="text-sm font-bold">Email Us</div>
                <div className="text-sm text-text-muted">info@nutzycraft.com</div>
              </div>
            </div>
            <div className="glass-card flex items-center gap-4 p-5">
              <Clock className="h-6 w-6 text-primary" />
              <div>
                <div className="text-sm font-bold">Business Hours</div>
                <div className="text-sm text-text-muted">Mon - Fri, 9:00 AM - 6:00 PM</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
