import { useState } from 'react';
import { PublicLayout } from '../../components/layout/PublicLayout';

type LegalTab = 'terms' | 'privacy' | 'refund';

export function LegalPage() {
  const [tab, setTab] = useState<LegalTab>('terms');

  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-6 pt-14 pb-16">
        <div className="mb-8 text-center">
          <h1 className="font-heading text-4xl font-extrabold sm:text-5xl">
            Legal &amp; <span className="gradient-text">Policies</span>
          </h1>
        </div>

        <div className="mb-6 flex flex-wrap justify-center gap-3">
          {(
            [
              ['terms', 'Terms & Conditions'],
              ['privacy', 'Privacy Policy'],
              ['refund', 'Refund Policy'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`cursor-pointer rounded-full px-6 py-2.5 font-heading text-sm font-bold transition ${
                tab === key
                  ? 'bg-brand text-on-brand shadow-md'
                  : 'border border-line bg-surface text-fg hover:border-brand'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="glass-card space-y-4 p-8 text-sm leading-relaxed text-fg-muted">
          {tab === 'terms' && (
            <>
              <h2 className="font-heading text-2xl font-extrabold">Terms and Conditions</h2>
              <p>
                <strong>Last Updated:</strong> August 15, 2026
              </p>
              <p>
                These Terms govern your access to and use of NutzyCraft, operated by Nutzycraft Pvt Ltd in Sri Lanka.
              </p>
              <h3 className="pt-2 font-heading text-base font-bold">1. The NutzyCraft Platform</h3>
              <p>
                NutzyCraft operates as a digital services provider. Clients contract directly with Nutzycraft Pvt Ltd
                and we fulfill projects utilizing our vetted subcontractor network.
              </p>
              <h3 className="pt-2 font-heading text-base font-bold">2. Project Contracts &amp; Milestones</h3>
              <p>
                Clients fund project milestones in Sri Lankan Rupees (LKR) via direct bank transfer to Nutzycraft Pvt
                Ltd prior to commencement of work. Completed IP transfers upon milestone approval.
              </p>
              <h3 className="pt-2 font-heading text-base font-bold">3. Governing Law</h3>
              <p>Governed by the laws of the Democratic Socialist Republic of Sri Lanka. Questions: info@nutzycraft.com.</p>
            </>
          )}

          {tab === 'privacy' && (
            <>
              <h2 className="font-heading text-2xl font-extrabold">Privacy Policy</h2>
              <p>
                <strong>Last Updated:</strong> August 15, 2026
              </p>
              <p>
                Nutzycraft Pvt Ltd respects your privacy and collects only account, profile, communication, and project
                data required to operate the platform. Uploaded bank transfer receipts are stored privately and
                accessed only by authorized administrators and the transaction owner for verification.
              </p>
              <p>
                You may update or delete your account anytime from Settings or by contacting info@nutzycraft.com.
              </p>
            </>
          )}

          {tab === 'refund' && (
            <>
              <h2 className="font-heading text-2xl font-extrabold">Refund Policy</h2>
              <p>
                <strong>Last Updated:</strong> August 15, 2026
              </p>
              <p>
                Clients may be eligible for milestone refunds in the event of mutual cancellation prior to work
                commencing or failure to deliver agreed scope. Once a milestone is approved and funds are released, the
                payment is final. Approved refunds are returned via bank transfer within 5–10 business days.
              </p>
            </>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
