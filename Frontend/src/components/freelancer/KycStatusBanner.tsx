import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Clock, Lock, ShieldAlert, ShieldCheck, ArrowRight, X } from 'lucide-react';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch } from '@/lib/api';
import type { KycStatus } from '@/types/api';

export function normalizeKycStatus(status?: KycStatus | string | null): KycStatus {
  const s = (status || '').toUpperCase();
  if (s === 'APPROVED' || s === 'PENDING' || s === 'REJECTED') {
    return s;
  }
  return 'NOT_SUBMITTED';
}

export function KycStatusBanner({
  status,
  rejectionReason,
  dismissed = false,
}: {
  status?: KycStatus | string | null;
  rejectionReason?: string | null;
  dismissed?: boolean;
}) {
  const queryClient = useQueryClient();
  const { toast } = useNotify();
  const [localDismissed, setLocalDismissed] = useState(false);
  const [dismissing, setDismissing] = useState(false);

  const normalized = normalizeKycStatus(status);

  const handleDismiss = async () => {
    setLocalDismissed(true);
    setDismissing(true);
    try {
      await apiFetch('/api/freelancers/me/kyc/dismiss-banner', { method: 'PUT' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['freelancer', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['freelancer', 'dashboard'] }),
      ]);
    } catch {
      setLocalDismissed(false);
      toast('Could not dismiss notification. Please try again.', 'error');
    } finally {
      setDismissing(false);
    }
  };

  if (normalized === 'APPROVED') {
    if (dismissed || localDismissed) {
      return null;
    }
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-emerald-900">Identity Verified</h3>
            <p className="text-xs text-emerald-800/85 mt-0.5">
              Your identity has been approved by our admin team. Your profile is now public to clients and you can apply for jobs and submit proposals.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/freelancer/verify-identity"
            className="px-3.5 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-emerald-800 hover:bg-emerald-100/60"
          >
            View Status
          </Link>
          <button
            type="button"
            aria-label="Dismiss notification"
            title="Dismiss"
            disabled={dismissing}
            onClick={handleDismiss}
            className="cursor-pointer w-8 h-8 rounded-xl bg-white/80 border border-emerald-200 text-emerald-700 flex items-center justify-center hover:bg-emerald-100/80 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (normalized === 'PENDING') {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-amber-900">Identity Verification Under Review</h3>
            <p className="text-xs text-amber-800/85 mt-0.5">
              An admin is reviewing your submitted ID. Your profile will remain hidden from clients and applying for jobs or proposals stays locked until approved.
            </p>
          </div>
        </div>
        <Link
          to="/freelancer/verify-identity"
          className="px-3.5 py-2 rounded-xl bg-white border border-amber-200 text-xs font-bold text-amber-900 hover:bg-amber-100/60"
        >
          View Submission
        </Link>
      </div>
    );
  }

  if (normalized === 'REJECTED') {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50/90 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-red-900">Identity Verification Needs Resubmission</h3>
            <p className="text-xs text-red-800/90 mt-0.5">
              {rejectionReason
                ? `Reason: ${rejectionReason}`
                : 'Your previous verification document could not be approved. Please resubmit a clear copy.'}
              {' '}Your profile stays hidden and job applications remain locked until approved.
            </p>
          </div>
        </div>
        <Link
          to="/freelancer/verify-identity"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700"
        >
          Resubmit KYC <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-brown/15 bg-gradient-to-r from-amber-50/90 via-cream to-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-brown text-white flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-brown-dark">Verify Your Identity to Go Live</h3>
          <p className="text-xs text-brown/75 mt-0.5">
            Your profile is currently hidden from clients and applying for jobs or proposals is locked. Submit your KYC verification for admin approval to unlock everything.
          </p>
        </div>
      </div>
      <Link
        to="/freelancer/verify-identity"
        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark shadow-xs"
      >
        <ShieldCheck className="w-4 h-4" /> Verify Identity (KYC)
      </Link>
    </div>
  );
}

export function KycLockedGate({
  status,
  rejectionReason,
  feature = 'applying for jobs and submitting proposals',
}: {
  status?: KycStatus | string | null;
  rejectionReason?: string | null;
  feature?: string;
}) {
  const normalized = normalizeKycStatus(status);
  const isPending = normalized === 'PENDING';
  const isRejected = normalized === 'REJECTED';

  return (
    <div className="glass-panel p-8 sm:p-12 max-w-2xl mx-auto text-center space-y-4">
      <div
        className={`mx-auto w-14 h-14 rounded-2xl flex items-center justify-center ${
          isPending
            ? 'bg-amber-100 text-amber-700'
            : isRejected
              ? 'bg-red-100 text-red-600'
              : 'bg-cream border border-brown/15 text-brown-dark'
        }`}
      >
        {isPending ? (
          <Clock className="w-7 h-7" />
        ) : isRejected ? (
          <ShieldAlert className="w-7 h-7" />
        ) : (
          <Lock className="w-7 h-7" />
        )}
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-extrabold text-brown-dark">
          {isPending
            ? 'Verification Pending Admin Approval'
            : isRejected
              ? 'Verification Rejected — Resubmission Required'
              : 'Identity Verification Required'}
        </h2>
        <p className="text-sm text-brown/75 max-w-lg mx-auto leading-relaxed">
          {isPending
            ? `Your documents have been submitted and are waiting for admin review. Once approved, your profile will go public and ${feature} will unlock automatically.`
            : isRejected
              ? `${rejectionReason ? `Reason: ${rejectionReason}. ` : ''}Please upload a new document so an admin can verify your identity and unlock ${feature}.`
              : `To keep NutzyCraft safe, your profile remains hidden from clients and ${feature} is locked until an admin approves your identity verification (KYC).`}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          to="/freelancer/verify-identity"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brown text-white text-sm font-bold hover:bg-brown-dark shadow-xs"
        >
          <ShieldCheck className="w-4 h-4" />
          {isPending ? 'View Submission Status' : isRejected ? 'Resubmit Verification' : 'Verify Identity (KYC)'}
        </Link>
        <Link
          to="/freelancer/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-brown/20 bg-white/80 text-sm font-bold text-brown-dark hover:bg-white"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
