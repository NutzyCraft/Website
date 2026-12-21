import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FileText, Loader2, ArrowRight, Compass, ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { KycLockedGate, KycStatusBanner } from '@/components/freelancer/KycStatusBanner';
import { apiFetch, formatCurrencyLkr } from '@/lib/api';
import type { FreelancerMyProfileDTO, Proposal } from '@/types/api';

function badgeStyle(status: string) {
  const s = (status || '').toUpperCase();
  if (s === 'ACCEPTED') return 'bg-success-100 text-success-800';
  if (s === 'DECLINED' || s === 'REJECTED') return 'bg-danger-100 text-danger-700';
  return 'bg-warning-100 text-warning-800';
}

export function MyProposalsPage() {
  const { data: profile, isLoading: loadingProfile } = useQuery<FreelancerMyProfileDTO>({
    queryKey: ['freelancer', 'me'],
    queryFn: () => apiFetch<FreelancerMyProfileDTO>('/api/freelancers/me'),
  });

  const isKycVerified = Boolean(profile?.kycVerified || profile?.kycStatus === 'APPROVED');

  const { data: proposals = [], isLoading } = useQuery<Proposal[]>({
    queryKey: ['proposals', 'mine'],
    queryFn: () => apiFetch<Proposal[]>('/api/proposals/my-proposals'),
  });

  return (
    <DashboardLayout
      role="FREELANCER"
      title="My Proposals"
      subtitle="Track the status of your submitted bids and active contracts"
      actions={
        loadingProfile || isKycVerified ? (
          <Link
            to="/freelancer/find-jobs"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover"
          >
            <Compass className="w-4 h-4" /> Browse Jobs
          </Link>
        ) : (
          <Link
            to="/freelancer/verify-identity"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-warning-600 text-on-brand text-sm font-bold hover:bg-warning-solid-hover"
          >
            <ShieldCheck className="w-4 h-4" /> Verify Identity
          </Link>
        )
      }
    >
      {loadingProfile || isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading proposals...
        </div>
      ) : !isKycVerified && proposals.length === 0 ? (
        <KycLockedGate
          status={profile?.kycStatus}
          rejectionReason={profile?.kycRejectionReason}
          feature="submitting proposals and applying for jobs"
        />
      ) : proposals.length === 0 ? (
        <div className="glass-panel p-12 text-center space-y-3 text-fg/65">
          <FileText className="w-10 h-10 text-brand-strong mx-auto opacity-75" />
          <p className="font-bold">You have not submitted any proposals yet.</p>
          <Link
            to="/freelancer/find-jobs"
            className="inline-block px-5 py-2.5 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover"
          >
            Find Jobs to Apply
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {!isKycVerified && (
            <KycStatusBanner status={profile?.kycStatus} rejectionReason={profile?.kycRejectionReason} />
          )}
          {proposals.map((p) => (
            <div
              key={p.id}
              className="glass-card p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2.5">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${badgeStyle(p.status)}`}>
                    {p.status || 'PENDING'}
                  </span>
                  <span className="text-xs text-fg/55">
                    Submitted {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—'}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-fg-strong">{p.job?.title || 'Project'}</h3>
                <p className="text-xs text-fg/65 line-clamp-2">{p.coverLetter}</p>
                <div className="text-xs font-bold text-fg/80 pt-1">
                  Your Bid: <span className="text-success-700">{formatCurrencyLkr(p.bidAmount)}</span> &bull; Delivery:{' '}
                  {p.deliveryTime}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {p.status?.toUpperCase() === 'ACCEPTED' && p.job?.id && (
                  <Link
                    to={`/freelancer/track-job?jobId=${p.job.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover"
                  >
                    Open Workspace <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                <Link
                  to={`/freelancer/proposals/${p.id}`}
                  className="px-4 py-2 rounded-xl border border-line-warm/20 bg-surface/85 text-xs font-bold text-fg-strong hover:bg-surface"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
