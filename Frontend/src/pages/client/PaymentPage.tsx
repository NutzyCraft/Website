import { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CreditCard, FileText, Info, Loader2, Lock, MapPin, ShieldCheck, ShoppingCart, ArrowLeft } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, avatarFallback, formatCurrencyLkr } from '@/lib/api';
import type { PayHereCheckoutParams } from '@/types/api';

export function PaymentPage() {
  const [searchParams] = useSearchParams();
  const { backendUser, clerkEmail } = useAuth();
  const payhereFormRef = useRef<HTMLFormElement>(null);

  const milestoneId = searchParams.get('milestoneId') || '';
  const jobId = searchParams.get('jobId') || '';
  const amountParam = searchParams.get('amount') || '';
  const titleParam = searchParams.get('title') || 'Project Milestone';
  const decodedTitle = (() => {
    try {
      return decodeURIComponent(titleParam);
    } catch {
      return titleParam;
    }
  })();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checkoutData, setCheckoutData] = useState<PayHereCheckoutParams | null>(null);

  useEffect(() => {
    const fullName = backendUser?.fullName?.trim() || '';
    if (fullName && !firstName && !lastName) {
      const parts = fullName.split(/\s+/);
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' '));
    }
    const preferredEmail = backendUser?.email || clerkEmail || '';
    if (preferredEmail && !email) {
      setEmail(preferredEmail);
    }
  }, [backendUser, clerkEmail, firstName, lastName, email]);

  useEffect(() => {
    if (checkoutData && payhereFormRef.current) {
      payhereFormRef.current.submit();
    }
  }, [checkoutData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneId) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<PayHereCheckoutParams>('/api/payment/payhere/initiate', {
        method: 'POST',
        body: JSON.stringify({
          milestoneId,
          jobId: jobId || undefined,
          amount: amountParam || undefined,
          currency: 'LKR',
          itemDescription: decodedTitle,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          phone: phone.trim(),
        }),
      });
      setCheckoutData(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to initiate payment');
      setSubmitting(false);
    }
  };

  const isLive = checkoutData?.live === true || checkoutData?.live === 'true';
  const actionUrl = isLive ? 'https://www.payhere.lk/pay/checkout' : 'https://sandbox.payhere.lk/pay/checkout';

  return (
    <DashboardLayout
      role="CLIENT"
      title="Milestone Escrow Payment"
      subtitle="Secure PayHere checkout to fund your project milestone"
      actions={
        jobId ? (
          <Link
            to={`/client/track-job?jobId=${encodeURIComponent(jobId)}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-line-warm/20 bg-surface/80 text-xs font-bold text-fg-strong hover:bg-surface"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Project
          </Link>
        ) : undefined
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-5xl">
        {/* Left: Billing Form */}
        <div className="lg:col-span-7 glass-panel p-6 sm:p-8">
          <h2 className="text-lg font-extrabold text-fg-strong flex items-center gap-2 mb-3">
            <CreditCard className="w-5 h-5 text-brand-strong" /> Payment Details
          </h2>
          <p className="text-sm text-fg/75 leading-relaxed mb-6">
            Please confirm your billing details below. Clicking{' '}
            <strong className="text-fg-strong">&ldquo;Fund Milestone via PayHere&rdquo;</strong> will redirect you to
            our secure payment gateway. You are making this payment directly to{' '}
            <strong className="text-fg-strong">Nutzycraft Pvt Ltd</strong>.
          </p>

          {!milestoneId && (
            <div className="mb-5 p-4 rounded-xl bg-danger-50 border border-danger-200 text-danger-700 text-sm font-semibold">
              Missing milestone ID. Please start checkout from your project tracking page.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">First Name</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g., Kasun"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Last Name</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="e.g., Perera"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-fg-strong mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-fg-strong mb-1.5">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+94 77 000 0000"
                className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-danger-50 border border-danger-200 text-danger-700 text-sm font-semibold">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={!milestoneId || submitting}
              className="w-full mt-2 py-3.5 px-6 rounded-xl bg-brand-ink text-on-brand font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-brand-ink-hover disabled:opacity-50 cursor-pointer shadow-sm transition-colors"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              {submitting ? 'Preparing secure checkout...' : 'Fund Milestone via PayHere'}
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-fg/60 pt-2">
              <ShieldCheck className="w-4 h-4 text-success-600" />
              256-bit SSL &middot; Powered by PayHere
            </div>
          </form>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 glass-panel p-6 sm:p-8 h-fit space-y-5">
          <h2 className="text-lg font-extrabold text-fg-strong flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-brand-strong" /> Order Summary
          </h2>

          <div className="flex items-center gap-3.5 pb-4 border-b border-line-warm/10">
            <img
              src={avatarFallback('NutzyCraft', 50)}
              alt="NutzyCraft"
              className="w-12 h-12 rounded-xl object-cover"
            />
            <div>
              <div className="font-extrabold text-fg-strong text-sm">{decodedTitle}</div>
              <div className="text-xs text-fg/60">Managed by Nutzycraft Pvt Ltd</div>
            </div>
          </div>

          <div className="flex items-center justify-between text-base font-extrabold text-fg-strong py-1">
            <span>Milestone Cost</span>
            <span>{amountParam ? formatCurrencyLkr(parseFloat(amountParam)) : 'LKR —'}</span>
          </div>

          <div className="p-3.5 rounded-xl bg-brand-strong/10 border border-brand-strong/25 text-xs text-fg-strong leading-relaxed flex gap-2.5">
            <Info className="w-4 h-4 text-brand-strong shrink-0 mt-0.5" />
            <span>
              Payment is made directly to <strong>Nutzycraft Pvt Ltd</strong>. This milestone will be released to the
              project upon your approval of the delivered work.
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-canvas/60 border border-line-warm/10 text-xs text-fg/70 space-y-1">
            <div className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-fg/60" />
              <span>
                Contract Party: <strong>Nutzycraft Pvt Ltd</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-fg/60" />
              <span>Sri Lanka &bull; info@nutzycraft.com</span>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden PayHere POST Form */}
      {checkoutData && (
        <form ref={payhereFormRef} method="post" action={actionUrl} className="hidden">
          <input type="hidden" name="merchant_id" value={checkoutData.merchantId} />
          <input type="hidden" name="return_url" value={checkoutData.returnUrl} />
          <input type="hidden" name="cancel_url" value={checkoutData.cancelUrl} />
          <input type="hidden" name="notify_url" value={checkoutData.notifyUrl} />
          <input type="hidden" name="order_id" value={checkoutData.orderId} />
          <input type="hidden" name="items" value={checkoutData.items} />
          <input type="hidden" name="amount" value={String(checkoutData.amount)} />
          <input type="hidden" name="currency" value={checkoutData.currency} />
          <input type="hidden" name="hash" value={checkoutData.hash} />
          <input type="hidden" name="first_name" value={firstName.trim()} />
          <input type="hidden" name="last_name" value={lastName.trim()} />
          <input type="hidden" name="email" value={email.trim()} />
          <input type="hidden" name="phone" value={phone.trim()} />
          <input type="hidden" name="address" value="N/A" />
          <input type="hidden" name="city" value="Colombo" />
          <input type="hidden" name="country" value="Sri Lanka" />
          <input type="hidden" name="custom_1" value={checkoutData.custom1 || milestoneId} />
          <input type="hidden" name="custom_2" value={checkoutData.custom2 || email.trim()} />
        </form>
      )}
    </DashboardLayout>
  );
}
