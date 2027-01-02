import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileText,
  Info,
  Loader2,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProofPreviewModal } from '@/components/shared/ProofPreviewModal';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch, formatCurrencyLkr } from '@/lib/api';
import type {
  JobPaymentSummaryDTO,
  MilestonePaymentStatusDTO,
  PlatformBankDetailsDTO,
  Transaction,
} from '@/types/api';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export function PaymentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const notify = useNotify();

  const milestoneId = searchParams.get('milestoneId') || '';
  const jobId = searchParams.get('jobId') || '';
  const transactionId = searchParams.get('transactionId') || '';

  const [referenceNumber, setReferenceNumber] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedTx, setSubmittedTx] = useState<Transaction | null>(null);
  const [viewProofTxId, setViewProofTxId] = useState<number | null>(null);

  const hasTarget = Boolean(milestoneId || jobId || transactionId);

  const { data: bankDetails, isLoading: bankLoading } = useQuery<PlatformBankDetailsDTO>({
    queryKey: ['payment', 'bank-details'],
    queryFn: () => apiFetch<PlatformBankDetailsDTO>('/api/payment/bank-details'),
  });

  const { data: jobPayment, isLoading: jobPaymentLoading } = useQuery<JobPaymentSummaryDTO>({
    queryKey: ['job-payment', jobId],
    queryFn: () => apiFetch<JobPaymentSummaryDTO>(`/api/payment/job/${jobId}`),
    enabled: Boolean(jobId),
  });

  useEffect(() => {
    if (!proofFile || !proofFile.type.startsWith('image/')) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(proofFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  const activeMilestone: MilestonePaymentStatusDTO | undefined = milestoneId
    ? jobPayment?.milestones.find((m) => String(m.milestoneId) === milestoneId)
    : undefined;

  const isJobLevel = !milestoneId;
  const effectiveStatus = submittedTx
    ? 'PENDING_APPROVAL'
    : activeMilestone
      ? activeMilestone.paymentStatus
      : isJobLevel
        ? jobPayment?.jobPaymentStatus || 'UNPAID'
        : 'UNPAID';

  const effectiveTxId = submittedTx?.id
    ?? activeMilestone?.inboundTransactionId
    ?? (isJobLevel ? jobPayment?.jobInboundTransaction?.id : undefined)
    ?? (transactionId ? Number(transactionId) : undefined);

  const effectiveHasProof = Boolean(
    submittedTx?.hasProof
    ?? activeMilestone?.hasProof
    ?? (isJobLevel ? jobPayment?.jobInboundTransaction?.hasProof : false)
  );

  const effectiveRejectionReason =
    activeMilestone?.rejectionReason
    ?? (isJobLevel ? jobPayment?.jobInboundTransaction?.rejectionReason : null);

  const displayTitle = activeMilestone
    ? activeMilestone.title
    : jobPayment?.jobTitle
      ? `Full Project: ${jobPayment.jobTitle}`
      : milestoneId
        ? `Milestone #${milestoneId}`
        : jobId
          ? `Project #${jobId}`
          : 'Project Payment';

  const displayAmount = activeMilestone?.amount
    ?? (isJobLevel ? (jobPayment?.jobInboundTransaction?.amount ?? jobPayment?.jobBudget) : null)
    ?? null;

  const bankConfigured = Boolean(
    bankDetails?.bankName?.trim() && bankDetails?.accountNumber?.trim()
  );

  const handleCopy = async (label: string, value?: string | null) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      notify.toast(`${label} copied!`, 'success');
    } catch {
      notify.toast('Could not copy automatically. Please copy manually.', 'info');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    const normalizedType = file.type.toLowerCase();
    if (normalizedType && !ALLOWED_MIME_TYPES.has(normalizedType)) {
      setErrorMsg('Unsupported file type. Please upload a JPEG, PNG, WEBP image, or a PDF slip.');
      return;
    }
    if (file.size === 0) {
      setErrorMsg('The selected file is empty.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg('Proof file exceeds the 10MB limit.');
      return;
    }
    // Keep original file uncompressed so receipt text, amounts, and magic bytes stay intact
    setProofFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasTarget) return;
    if (!proofFile) {
      setErrorMsg('Please attach your bank transfer proof slip (JPEG, PNG, WEBP, or PDF).');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('proof', proofFile);
      if (milestoneId) formData.append('milestoneId', milestoneId);
      if (jobId) formData.append('jobId', jobId);
      if (transactionId) formData.append('transactionId', transactionId);
      if (referenceNumber.trim()) formData.append('referenceNumber', referenceNumber.trim());

      const tx = await apiFetch<Transaction>('/api/payment/bank-transfer/submit', {
        method: 'POST',
        body: formData,
      });

      setSubmittedTx(tx);
      setProofFile(null);
      await Promise.all([
        jobId ? queryClient.invalidateQueries({ queryKey: ['job-payment', jobId] }) : Promise.resolve(),
        jobId ? queryClient.invalidateQueries({ queryKey: ['milestones', jobId] }) : Promise.resolve(),
        queryClient.invalidateQueries({ queryKey: ['transactions', 'mine'] }),
      ]);
      notify.toast('Bank transfer proof submitted for admin verification!', 'success');

      if (jobId) {
        navigate(`/client/track-job?jobId=${encodeURIComponent(jobId)}&payment=submitted`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit bank transfer proof.');
    } finally {
      setSubmitting(false);
    }
  };

  const formBlocked = effectiveStatus === 'PAID' || effectiveStatus === 'PENDING_APPROVAL';

  return (
    <DashboardLayout
      role="CLIENT"
      title="Manual Bank Transfer Payment"
      subtitle="Transfer to NutzyCraft's bank account and upload your receipt for verification"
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
        {/* Left: Bank Details + Upload Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Receiving Bank Details Card */}
          <div className="glass-panel p-6 sm:p-7 space-y-4">
            <h2 className="text-lg font-extrabold text-fg-strong flex items-center gap-2">
              <Building2 className="w-5 h-5 text-brand-strong" /> Transfer To (NutzyCraft Bank Account)
            </h2>

            {bankLoading ? (
              <div className="flex items-center gap-2 text-sm text-fg/65 py-4">
                <Loader2 className="w-4 h-4 animate-spin text-brand-strong" /> Loading bank account details...
              </div>
            ) : !bankConfigured ? (
              <div className="p-4 rounded-xl bg-warning-50 border border-warning-200 text-warning-800 text-sm font-semibold">
                Receiving bank account details have not been configured yet. Please contact support before transferring.
              </div>
            ) : (
              <div className="space-y-3">
                {[
                  { label: 'Bank Name', value: bankDetails?.bankName },
                  { label: 'Branch / Code', value: bankDetails?.branch },
                  { label: 'Account Name', value: bankDetails?.accountName },
                  { label: 'Account Number', value: bankDetails?.accountNumber, mono: true },
                ]
                  .filter((row) => Boolean(row.value))
                  .map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line-warm/15 bg-surface/80 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold uppercase text-fg/55">{row.label}</div>
                        <div
                          className={`text-sm font-extrabold text-fg-strong break-all ${
                            row.mono ? 'font-mono tracking-wide' : ''
                          }`}
                        >
                          {row.value}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(row.label, row.value)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line-warm/20 bg-canvas/70 text-xs font-bold text-fg-strong hover:bg-canvas shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </button>
                    </div>
                  ))}

                {bankDetails?.instructions && (
                  <div className="p-3.5 rounded-xl bg-info-50 border border-info-200 text-xs text-info-900 leading-relaxed flex gap-2">
                    <Info className="w-4 h-4 text-info-700 shrink-0 mt-0.5" />
                    <span>{bankDetails.instructions}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Proof Submission Card */}
          <div className="glass-panel p-6 sm:p-7 space-y-5">
            <h2 className="text-lg font-extrabold text-fg-strong flex items-center gap-2">
              <Upload className="w-5 h-5 text-brand-strong" /> Upload Transfer Proof
            </h2>

            {!hasTarget && (
              <div className="p-4 rounded-xl bg-danger-50 border border-danger-200 text-danger-700 text-sm font-semibold">
                Missing project or milestone reference. Please open this page from your project tracking page.
              </div>
            )}

            {effectiveStatus === 'PAID' && (
              <div className="p-4 rounded-xl bg-success-50 border border-success-200 space-y-3">
                <div className="flex items-start gap-2.5 text-success-800">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="text-sm font-bold">
                    This payment has been approved by our team. Thank you!
                  </div>
                </div>
                {effectiveTxId && effectiveHasProof && (
                  <button
                    type="button"
                    onClick={() => setViewProofTxId(effectiveTxId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Approved Slip
                  </button>
                )}
              </div>
            )}

            {effectiveStatus === 'PENDING_APPROVAL' && (
              <div className="p-4 rounded-xl bg-warning-50 border border-warning-200 space-y-3">
                <div className="flex items-start gap-2.5 text-warning-900">
                  <Clock className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="text-sm font-semibold">
                    Your bank transfer proof has been submitted and is awaiting admin approval. You will be notified
                    once verified.
                  </div>
                </div>
                {effectiveTxId && effectiveHasProof && (
                  <button
                    type="button"
                    onClick={() => setViewProofTxId(effectiveTxId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-warning-300 bg-surface text-xs font-bold text-warning-900 hover:bg-warning-100 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Submitted Slip
                  </button>
                )}
              </div>
            )}

            {effectiveStatus === 'REJECTED' && (
              <div className="p-4 rounded-xl bg-danger-50 border border-danger-200 text-danger-800 space-y-1">
                <div className="flex items-center gap-2 text-sm font-extrabold">
                  <AlertCircle className="w-4 h-4" /> Previous proof was rejected
                </div>
                <p className="text-xs leading-relaxed">
                  {effectiveRejectionReason || 'Please check your bank transfer receipt and upload a clear copy.'}
                </p>
              </div>
            )}

            {hasTarget && !formBlocked && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-fg-strong mb-1.5">
                    Bank Transfer Reference Number <span className="text-fg/50 font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="e.g., TXN-20261229-00123"
                    className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-fg-strong mb-1.5">
                    Proof Slip (JPEG, PNG, WEBP, or PDF — max 10 MB)
                  </label>
                  <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line-warm/30 bg-surface/60 px-6 py-7 text-center hover:border-brand-strong hover:bg-surface/90 cursor-pointer transition-colors">
                    <Upload className="w-6 h-6 text-brand-strong" />
                    <span className="text-sm font-bold text-fg-strong">
                      {proofFile ? 'Change selected file' : 'Click to select bank transfer receipt'}
                    </span>
                    <span className="text-xs text-fg/60">Screenshots, scanned slips, or bank PDF receipts</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>

                  {proofFile && (
                    <div className="mt-3 rounded-xl border border-line-warm/20 bg-surface/90 p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {previewUrl ? (
                          <img
                            src={previewUrl}
                            alt="Selected slip preview"
                            className="w-14 h-14 rounded-lg object-cover border border-line-warm/15 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-brand/15 text-brand-strong flex items-center justify-center shrink-0">
                            <FileText className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-fg-strong truncate">{proofFile.name}</div>
                          <div className="text-[11px] text-fg/60">
                            {(proofFile.size / 1024).toFixed(1)} KB &bull; {proofFile.type || 'Receipt'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setProofFile(null)}
                        className="p-1.5 rounded-lg text-fg/60 hover:text-danger-600 hover:bg-danger-50 cursor-pointer"
                        title="Remove file"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-danger-50 border border-danger-200 text-danger-700 text-sm font-semibold">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !proofFile || !bankConfigured}
                  className="w-full py-3.5 px-6 rounded-xl bg-brand-ink text-on-brand font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-brand-ink-hover disabled:opacity-50 cursor-pointer shadow-sm transition-colors"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {submitting
                    ? 'Uploading proof slip...'
                    : effectiveStatus === 'REJECTED'
                      ? 'Resubmit Bank Transfer Proof'
                      : 'Submit Bank Transfer Proof'}
                </button>

                <div className="flex items-center justify-center gap-2 text-xs text-fg/60 pt-1">
                  <ShieldCheck className="w-4 h-4 text-success-600" />
                  Receipts are stored privately and reviewed only by NutzyCraft admins
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 glass-panel p-6 sm:p-7 h-fit space-y-5">
          <h2 className="text-lg font-extrabold text-fg-strong">Payment Summary</h2>

          <div className="pb-4 border-b border-line-warm/10 space-y-1">
            <div className="text-xs font-bold uppercase text-fg/55">
              {milestoneId ? 'Milestone' : 'Project Payment'}
            </div>
            <div className="font-extrabold text-fg-strong text-base">{displayTitle}</div>
            <div className="text-xs text-fg/60">Paid directly to Nutzycraft Pvt Ltd</div>
          </div>

          <div className="flex items-center justify-between text-base font-extrabold text-fg-strong py-1">
            <span>Amount Due (LKR)</span>
            <span>
              {jobPaymentLoading ? (
                <Loader2 className="w-4 h-4 animate-spin inline text-brand-strong" />
              ) : displayAmount != null ? (
                formatCurrencyLkr(displayAmount)
              ) : (
                'LKR —'
              )}
            </span>
          </div>

          <div className="rounded-xl bg-canvas/60 border border-line-warm/10 p-4 space-y-3 text-xs text-fg/75">
            <div className="font-extrabold text-fg-strong uppercase text-[11px]">How it works</div>
            <ol className="space-y-2 list-decimal list-inside leading-relaxed">
              <li>Transfer the exact amount in LKR to the NutzyCraft bank account.</li>
              <li>Upload your deposit slip or online transfer receipt on this page.</li>
              <li>Once an admin approves it, your milestone is marked paid and work proceeds securely.</li>
            </ol>
          </div>

          <div className="p-3.5 rounded-xl bg-brand-strong/10 border border-brand-strong/25 text-xs text-fg-strong leading-relaxed flex gap-2.5">
            <Info className="w-4 h-4 text-brand-strong shrink-0 mt-0.5" />
            <span>
              The exact payable amount is always verified server-side from your project or milestone record.
            </span>
          </div>
        </div>
      </div>

      <ProofPreviewModal
        transactionId={viewProofTxId}
        title="Your Bank Transfer Proof Slip"
        onClose={() => setViewProofTxId(null)}
      />
    </DashboardLayout>
  );
}
