import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Paperclip } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useNotify } from '../../context/NotifyContext';
import { apiFetch, avatarFallback, safeExternalUrl } from '../../lib/api';
import type { Proposal } from '../../types/api';

export function ClientJobProposalsPage() {
  const [searchParams] = useSearchParams();
  const jobId = searchParams.get('jobId');
  const notify = useNotify();
  const queryClient = useQueryClient();

  const { data: proposals = [], isLoading, isError, error } = useQuery({
    queryKey: ['job-proposals', jobId],
    queryFn: () => apiFetch<Proposal[]>(`/api/proposals/job/${jobId}`),
    enabled: Boolean(jobId),
  });

  const acceptMutation = useMutation({
    mutationFn: (proposalId: number) => apiFetch<void>(`/api/proposals/${proposalId}/accept`, { method: 'POST' }),
    onSuccess: async () => {
      await notify.alert('Freelancer hired! Project is now IN PROGRESS.', 'success');
      queryClient.invalidateQueries({ queryKey: ['job-proposals', jobId] });
      queryClient.invalidateQueries({ queryKey: ['my-jobs'] });
    },
    onError: (err) => notify.alert(err instanceof Error ? err.message : 'Failed to accept proposal', 'error'),
  });

  return (
    <DashboardLayout role="CLIENT" title="Job Proposals" subtitle="Review bids and hire the right freelancer.">
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/70 text-xs uppercase text-text-muted">
                <th className="px-5 py-4">Freelancer</th>
                <th className="px-4 py-4">Bid Amount</th>
                <th className="px-4 py-4">Delivery</th>
                <th className="px-4 py-4">Cover Letter</th>
                <th className="px-4 py-4">Date</th>
                <th className="px-4 py-4">Attachments</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!jobId ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-text-muted">
                    No Job ID provided.
                  </td>
                </tr>
              ) : isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-text-muted">
                    Loading proposals...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-red-500">
                    Error: {error instanceof Error ? error.message : 'Failed to load proposals'}
                  </td>
                </tr>
              ) : proposals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-text-muted">
                    No proposals received yet.
                  </td>
                </tr>
              ) : (
                proposals.map((p) => {
                  const name = p.freelancer.deletedAt ? 'User Deleted' : p.freelancer.fullName;
                  const attachments = p.attachments
                    ? p.attachments.split(',').map((s) => s.trim()).filter(Boolean)
                    : [];
                  return (
                    <tr key={p.id} className="border-b border-stone-100">
                      <td className="px-5 py-4">
                        <Link
                          to={`/client/freelancers/view?userId=${p.freelancer.id}`}
                          className="flex items-center gap-3 hover:underline"
                        >
                          <img
                            src={avatarFallback(name, 80)}
                            alt={name}
                            className="h-9 w-9 rounded-full object-cover"
                          />
                          <div>
                            <div className="font-bold text-primary">{name}</div>
                            {p.freelancer.email && <div className="text-xs text-stone-400">{p.freelancer.email}</div>}
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-4 font-bold">Rs {p.bidAmount}</td>
                      <td className="px-4 py-4">{p.deliveryTime}</td>
                      <td className="max-w-xs px-4 py-4 text-text-muted">
                        {p.coverLetter.length > 100 ? `${p.coverLetter.slice(0, 100)}...` : p.coverLetter}
                      </td>
                      <td className="px-4 py-4 text-xs text-stone-500">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-4">
                        {attachments.length === 0 ? (
                          <span className="text-xs text-stone-400">None</span>
                        ) : (
                          <div className="space-y-1">
                            {attachments.map((url, idx) => (
                              <a
                                key={idx}
                                href={safeExternalUrl(url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                              >
                                <Paperclip className="h-3.5 w-3.5" /> File {idx + 1}
                              </a>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/client/messages?userId=${p.freelancer.id}&name=${encodeURIComponent(name)}`}
                            className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-white"
                          >
                            Contact
                          </Link>
                          {p.status === 'ACCEPTED' ? (
                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                              Hired
                            </span>
                          ) : p.status === 'DECLINED' ? (
                            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-500">
                              Declined
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                if (await notify.confirm(`Hire ${name} for Rs ${p.bidAmount}?`)) {
                                  acceptMutation.mutate(p.id);
                                }
                              }}
                              className="cursor-pointer rounded-full border border-primary px-3.5 py-1.5 text-xs font-bold text-text-main hover:bg-primary hover:text-white"
                            >
                              Hire
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
