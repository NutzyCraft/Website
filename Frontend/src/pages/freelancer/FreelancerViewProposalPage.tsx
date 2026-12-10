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
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-brown/20 bg-white/80 text-xs font-bold text-brown-dark hover:bg-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All Proposals
        </Link>
      }
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-brown/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-caramel" /> Loading proposal...
        </div>
      ) : error || !proposal ? (
        <div className="glass-panel p-8 text-center text-red-600 font-semibold">Proposal not found.</div>
      ) : (
        <div className="glass-panel p-6 sm:p-8 max-w-3xl space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-brown/10">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-caramel/15 text-brown-dark text-xs font-extrabold mb-2">
                {proposal.status}
              </span>
              <h2 className="text-xl font-extrabold text-brown-dark">{proposal.job?.title || 'Project'}</h2>
              <p className="text-xs text-brown/60 mt-1">
                Submitted {proposal.createdAt ? new Date(proposal.createdAt).toLocaleString() : '—'}
              </p>
            </div>
            {proposal.status?.toUpperCase() === 'ACCEPTED' && proposal.job?.id && (
              <Link
                to={`/freelancer/track-job?jobId=${proposal.job.id}`}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
              >
                Open Workspace
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-cream/60 border border-brown/10">
              <p className="text-xs font-bold text-brown/60 uppercase">Your Bid Amount</p>
              <p className="text-lg font-extrabold text-emerald-700 mt-1">{formatCurrencyLkr(proposal.bidAmount)}</p>
            </div>
            <div className="p-4 rounded-xl bg-cream/60 border border-brown/10">
              <p className="text-xs font-bold text-brown/60 uppercase">Estimated Delivery</p>
              <p className="text-lg font-extrabold text-brown-dark mt-1">{proposal.deliveryTime}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-brown-dark mb-2">Cover Letter</h3>
            <p className="text-sm text-brown/80 whitespace-pre-line leading-relaxed bg-white/75 p-4 rounded-xl border border-brown/10">
              {proposal.coverLetter}
            </p>
          </div>

          {attachments.length > 0 && (
            <div>
              <h3 className="text-sm font-extrabold text-brown-dark mb-2">Attachments</h3>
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
                        className="flex items-center gap-1.5 text-xs font-bold text-caramel hover:underline"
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
