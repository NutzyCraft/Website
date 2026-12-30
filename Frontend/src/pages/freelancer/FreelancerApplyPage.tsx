import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Info, Loader2, Paperclip, Send, UploadCloud, Wallet, X } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { KycLockedGate } from '@/components/freelancer/KycStatusBanner';
import { useAuth } from '@/context/AuthContext';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch, apiUploadFile, avatarFallback, formatCurrencyLkr, safeExternalUrl, validExternalUrl } from '@/lib/api';
import type { FreelancerMyProfileDTO, JobDTO } from '@/types/api';

export function FreelancerApplyPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { backendUser } = useAuth();
  const { alert } = useNotify();

  const jobId = searchParams.get('jobId') || '';

  const [bidAmount, setBidAmount] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [deliveryUnit, setDeliveryUnit] = useState<'Days' | 'Weeks'>('Days');
  const [coverLetter, setCoverLetter] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  const { data: profile, isLoading: loadingProfile } = useQuery<FreelancerMyProfileDTO>({
    queryKey: ['freelancer', 'me'],
    queryFn: () => apiFetch<FreelancerMyProfileDTO>('/api/freelancers/me'),
  });

  const isKycVerified = Boolean(profile?.kycVerified || profile?.kycStatus === 'APPROVED');

  const { data: job, isLoading } = useQuery<JobDTO>({
    queryKey: ['job', jobId],
    queryFn: () => apiFetch<JobDTO>(`/api/jobs/${jobId}`),
    enabled: Boolean(jobId) && isKycVerified,
  });

  const { data: feeConfig } = useQuery<{ platformFeePercent: number }>({
    queryKey: ['payment', 'platform-fee'],
    queryFn: () => apiFetch<{ platformFeePercent: number }>('/api/payment/platform-fee'),
    staleTime: 60_000,
    enabled: isKycVerified,
  });

  const rawFeePercent = feeConfig?.platformFeePercent;
  const platformFeePercent =
    typeof rawFeePercent === 'number' && Number.isFinite(rawFeePercent) && rawFeePercent >= 0 && rawFeePercent <= 100
      ? rawFeePercent
      : 10;
  const formattedFeePercent = Number.isInteger(platformFeePercent)
    ? String(platformFeePercent)
    : platformFeePercent.toFixed(2).replace(/\.?0+$/, '');

  const parsedBid = Number.parseFloat(bidAmount);
  const hasValidBid = Number.isFinite(parsedBid) && parsedBid > 0;
  const commissionAmount = hasValidBid ? Math.round(parsedBid * (platformFeePercent / 100) * 100) / 100 : 0;
  const estimatedPayout = hasValidBid ? Math.max(0, Math.round((parsedBid - commissionAmount) * 100) / 100) : 0;

  const submitMutation = useMutation({
    mutationFn: async () => {
      const attachmentUrls: string[] = [];
      for (const f of files) {
        const url = await apiUploadFile(f);
        attachmentUrls.push(url);
      }
      return apiFetch('/api/proposals', {
        method: 'POST',
        body: JSON.stringify({
          email: backendUser?.email,
          jobId: Number(jobId),
          bidAmount: parseFloat(bidAmount),
          deliveryTime: `${deliveryTime} ${deliveryUnit}`,
          coverLetter,
          attachments: attachmentUrls,
        }),
      });
    },
    onSuccess: async () => {
      await alert('Proposal submitted successfully!', 'success');
      navigate('/freelancer/proposals');
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to submit proposal.', 'error');
    },
  });

  const clientAttachments = (job?.attachments || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);

  const clientName = job?.client?.deletedAt ? 'User Deleted' : job?.client?.fullName || 'Client';
  const clientAvatar = validExternalUrl(job?.client?.profilePictureUrl) || avatarFallback(clientName, 48);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId || !bidAmount || !deliveryTime || !coverLetter.trim()) {
      await alert('Please fill in bid amount, delivery time, and cover letter.', 'warning');
      return;
    }
    submitMutation.mutate();
  };

  return (
    <DashboardLayout
      role="FREELANCER"
      title="Submit Proposal"
      subtitle={job ? `Applying for "${job.title}"` : 'Submit your bid and cover letter'}
    >
      {loadingProfile ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Checking verification status...
        </div>
      ) : !isKycVerified ? (
        <KycLockedGate
          status={profile?.kycStatus}
          rejectionReason={profile?.kycRejectionReason}
          feature="applying for jobs and submitting proposals"
        />
      ) : !jobId ? (
        <div className="glass-panel p-8 text-center text-fg/70">
          No job specified.{' '}
          <Link to="/freelancer/find-jobs" className="text-brand-strong font-bold hover:underline">
            Browse jobs
          </Link>
          .
        </div>
      ) : isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading job details...
        </div>
      ) : !job ? (
        <div className="glass-panel p-8 text-center text-danger-600 font-semibold">Job not found.</div>
      ) : (
        <div className="glass-panel p-6 sm:p-8 max-w-4xl space-y-6">
          {/* Job Summary */}
          <div className="p-5 rounded-2xl bg-canvas/60 border border-line-warm/10 space-y-3">
            <h2 className="text-lg font-extrabold text-fg-strong">{job.title}</h2>
            <p className="text-sm text-fg/80 whitespace-pre-line">{job.description}</p>
            <div className="flex items-center gap-2 text-sm font-extrabold text-success-700">
              <Wallet className="w-4 h-4" /> Budget: {formatCurrencyLkr(job.budget)}
            </div>
            {clientAttachments.length > 0 && (
              <div className="pt-2 space-y-1">
                <div className="text-xs font-bold text-fg/70">Client Attachments:</div>
                {clientAttachments.map((url, idx) => {
                  const safe = safeExternalUrl(url);
                  const name = url.split('/').pop() || `Attachment ${idx + 1}`;
                  return (
                    safe && (
                      <a
                        key={idx}
                        href={safe}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs font-bold text-brand-strong hover:underline"
                      >
                        <Paperclip className="w-3.5 h-3.5" /> {name}
                      </a>
                    )
                  );
                })}
              </div>
            )}
          </div>

          {/* Client Card */}
          {job.client && (
            <Link
              to={`/freelancer/view-client?id=${job.client.id}`}
              className="flex items-center gap-3.5 p-4 rounded-2xl bg-surface/80 border border-line-warm/10 hover:border-brand-strong/40 transition-colors"
            >
              <img
                src={clientAvatar}
                alt={clientName}
                onError={(e) => {
                  if (e.currentTarget.dataset.fallback) return;
                  e.currentTarget.dataset.fallback = '1';
                  e.currentTarget.src = avatarFallback(clientName, 48);
                }}
                className="w-12 h-12 rounded-full object-cover shrink-0 bg-surface"
              />
              <div>
                <div className="font-extrabold text-fg-strong text-sm">{clientName}</div>
                <div className="text-xs text-fg/60">Client &middot; Click to view profile</div>
              </div>
            </Link>
          )}

          {/* Proposal Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <h3 className="text-base font-extrabold text-fg-strong mb-3">1. Terms</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-fg-strong mb-1.5">Bid Amount (LKR)</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    placeholder="e.g., 45000"
                    className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-fg-strong mb-1.5">Delivery Time</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      required
                      value={deliveryTime}
                      onChange={(e) => setDeliveryTime(e.target.value)}
                      placeholder="e.g., 7"
                      className="flex-1 px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                    />
                    <select
                      value={deliveryUnit}
                      onChange={(e) => setDeliveryUnit(e.target.value as 'Days' | 'Weeks')}
                      className="px-3 py-2.5 rounded-xl border border-line-warm/20 bg-surface text-sm font-bold text-fg-strong focus:outline-none focus:border-brand-strong"
                    >
                      <option value="Days">Days</option>
                      <option value="Weeks">Weeks</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-line-warm/15 bg-canvas/60 p-4 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-fg/80 leading-relaxed">
                  <Info className="w-4 h-4 text-brand-strong shrink-0 mt-0.5" />
                  <p>
                    A <span className="font-extrabold text-fg-strong">{formattedFeePercent}% platform commission fee</span>{' '}
                    will be deducted from your bid amount when payout takes place.
                  </p>
                </div>

                {hasValidBid && (
                  <div className="rounded-xl border border-line-warm/10 bg-surface/80 p-3.5 space-y-2 text-sm">
                    <div className="flex items-center justify-between text-fg/75">
                      <span>Your Bid Amount</span>
                      <span className="font-semibold text-fg-strong">{formatCurrencyLkr(parsedBid)}</span>
                    </div>
                    <div className="flex items-center justify-between text-fg/75">
                      <span>Platform Commission Fee ({formattedFeePercent}%)</span>
                      <span className="font-semibold text-danger-600">- {formatCurrencyLkr(commissionAmount)}</span>
                    </div>
                    <div className="border-t border-line-warm/15 pt-2 flex items-center justify-between">
                      <span className="font-extrabold text-fg-strong">Estimated Payout You'll Receive</span>
                      <span className="font-extrabold text-success-700">{formatCurrencyLkr(estimatedPayout)}</span>
                    </div>
                    <p className="text-[11px] text-fg/60">
                      This is the net amount transferred to your bank account after payout is processed.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-base font-extrabold text-fg-strong mb-2">2. Cover Letter</h3>
              <textarea
                rows={6}
                required
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Describe your relevant experience, approach to this project, and why the client should hire you..."
                className="w-full px-4 py-3 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
              />
            </div>

            <div>
              <h3 className="text-base font-extrabold text-fg-strong mb-2">3. Attachments (Optional)</h3>
              <label className="cursor-pointer flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-line-warm/20 bg-surface/60 hover:border-brand-strong transition-colors">
                <UploadCloud className="w-7 h-7 text-brand-strong mb-1.5" />
                <span className="text-sm font-bold text-fg-strong">Click to attach portfolio samples or PDFs</span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) {
                      setFiles((prev) => [...prev, ...Array.from(e.target.files || [])]);
                    }
                  }}
                />
              </label>

              {files.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {files.map((f, idx) => (
                    <li
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface border border-line-warm/10 text-xs font-semibold text-fg-strong"
                    >
                      <span className="truncate">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-danger-500 hover:text-danger-700 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link
                to="/freelancer/find-jobs"
                className="px-5 py-2.5 rounded-xl border border-line-warm/20 bg-surface/80 text-sm font-bold text-fg-strong hover:bg-surface"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitMutation.isPending}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover disabled:opacity-60 cursor-pointer"
              >
                {submitMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Submit Proposal
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
