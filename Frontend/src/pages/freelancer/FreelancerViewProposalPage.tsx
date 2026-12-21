import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Paperclip } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { apiFetch, formatCurrencyLkr, safeExternalUrl } from '@/lib/api';
import type { Proposal } from '@/types/api';

export function FreelancerViewProposalPage() {
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const id = paramId || searchParams.get('id') || '';

  const { data: proposal, isLoading, error } = useQuery<Proposal>({
    queryKey: ['proposal', id],
    queryFn: () => apiFetch<Proposal>(`/api/proposals/${id}`),
    enabled: Boolean(id),
  });

  const attachments = (proposal?.attachments || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);

  return (
    <DashboardLayout
      role="FREELANCER"
      title="Proposal Details"
      subtitle="Review your submitted bid, delivery timeline, and cover letter"
      actions={
        <Link
          to="/freelancer/proposals"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-line-warm/20 bg-surface/80 text-xs font-bold text-fg-strong hover:bg-surface"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All Proposals
        </Link>
      }
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading proposal...
        </div>
      ) : error || !proposal ? (
        <div className="glass-panel p-8 text-center text-danger-600 font-semibold">Proposal not found.</div>
      ) : (
        <div className="glass-panel p-6 sm:p-8 max-w-3xl space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-line-warm/10">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-strong/15 text-fg-strong text-xs font-extrabold mb-2">
                {proposal.status}
              </span>
              <h2 className="text-xl font-extrabold text-fg-strong">{proposal.job?.title || 'Project'}</h2>
              <p className="text-xs text-fg/60 mt-1">
                Submitted {proposal.createdAt ? new Date(proposal.createdAt).toLocaleString() : '—'}
              </p>
            </div>
            {proposal.status?.toUpperCase() === 'ACCEPTED' && proposal.job?.id && (
              <Link
                to={`/freelancer/track-job?jobId=${proposal.job.id}`}
                className="px-4 py-2 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover"
              >
                Open Workspace
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-canvas/60 border border-line-warm/10">
              <p className="text-xs font-bold text-fg/60 uppercase">Your Bid Amount</p>
              <p className="text-lg font-extrabold text-success-700 mt-1">{formatCurrencyLkr(proposal.bidAmount)}</p>
            </div>
            <div className="p-4 rounded-xl bg-canvas/60 border border-line-warm/10">
              <p className="text-xs font-bold text-fg/60 uppercase">Estimated Delivery</p>
              <p className="text-lg font-extrabold text-fg-strong mt-1">{proposal.deliveryTime}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-fg-strong mb-2">Cover Letter</h3>
            <p className="text-sm text-fg/80 whitespace-pre-line leading-relaxed bg-surface/75 p-4 rounded-xl border border-line-warm/10">
              {proposal.coverLetter}
            </p>
          </div>

          {attachments.length > 0 && (
            <div>
              <h3 className="text-sm font-extrabold text-fg-strong mb-2">Attachments</h3>
              <div className="space-y-1.5">
                {attachments.map((url, idx) => {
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
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
