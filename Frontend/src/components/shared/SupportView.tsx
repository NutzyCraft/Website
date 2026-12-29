import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { useNotify } from '../../context/NotifyContext';
import { apiFetch } from '../../lib/api';

const CLIENT_FAQS = [
  {
    q: 'How do I hire a freelancer?',
    a: 'Browse freelancers or post a job. Once you receive proposals, click "Hire" to start the contract and fund milestones securely.',
  },
  {
    q: 'Is my payment secure?',
    a: 'Yes, all payments are made via direct LKR bank transfer to Nutzycraft Pvt Ltd and verified by our team before being applied to your project milestone.',
  },
  {
    q: 'How can I dispute a job?',
    a: 'If you are unsatisfied with the work, contact our support team with your project details and our mediation team will assist.',
  },
  {
    q: 'Can I edit my job post?',
    a: 'You can manage active jobs from the "My Jobs" dashboard before hiring a freelancer.',
  },
];

const FREELANCER_FAQS = [
  {
    q: 'How do I get paid?',
    a: 'Once a client approves/funds your milestone, your payout is queued for manual bank transfer on the "Earnings" page.',
  },
  {
    q: 'How can I improve my proposal ranking?',
    a: 'Complete your profile, verify your identity, and tailor each cover letter to the client project requirements.',
  },
  {
    q: 'Where do I add my bank account details?',
    a: 'Go to Settings → Payout Bank Account Details to save your bank name, branch code, account holder name, and account number.',
  },
  {
    q: 'How do I verify my identity?',
    a: 'Visit the Identity Verification page from Settings to upload your government-issued ID.',
  },
];

export function SupportView({ role }: { role: 'CLIENT' | 'FREELANCER' }) {
  const notify = useNotify();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const faqs = role === 'CLIENT' ? CLIENT_FAQS : FREELANCER_FAQS;

  const submitMutation = useMutation({
    mutationFn: () =>
      apiFetch<string>('/api/support', {
        method: 'POST',
        body: JSON.stringify({ subject, message }),
      }),
    onSuccess: async () => {
      setSubject('');
      setMessage('');
      await notify.alert('Support message sent! We will reply shortly.', 'success');
    },
    onError: (err) => notify.alert(err instanceof Error ? err.message : 'Failed to send support message', 'error'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate();
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <h2 className="mb-4 font-heading text-xl font-extrabold">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={faq.q} className="glass-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between px-5 py-4 text-left font-bold text-fg"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`h-4 w-4 transition ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && <div className="border-t border-line-subtle px-5 py-3.5 text-sm text-fg-muted">{faq.a}</div>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-3xl bg-brand p-6 text-on-brand shadow-md">
          <h3 className="font-heading text-lg font-extrabold text-on-brand">Need Urgent Help?</h3>
          <p className="mt-1 mb-4 text-sm text-on-brand/90">Our support team is available to assist you.</p>
          <a
            href="mailto:info@nutzycraft.com"
            className="block w-full rounded-full bg-surface py-2.5 text-center font-heading text-sm font-bold text-fg hover:bg-surface-sunken"
          >
            Email Support
          </a>
        </div>

        <form onSubmit={handleSubmit} className="glass-card space-y-4 p-6">
          <h3 className="font-heading text-lg font-extrabold">Contact Us</h3>
          <div>
            <label className="mb-1.5 block text-sm font-bold">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Payment or Account Issue"
              className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold">Message</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your issue..."
              className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-brand"
            />
          </div>
          <button
            type="submit"
            disabled={submitMutation.isPending}
            className="w-full cursor-pointer rounded-full bg-brand py-3 font-heading text-sm font-bold text-on-brand transition hover:bg-brand-strong disabled:opacity-50"
          >
            {submitMutation.isPending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}
