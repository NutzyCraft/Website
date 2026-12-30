import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Paperclip } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useNotify } from '../../context/NotifyContext';
import { apiFetch, avatarFallback, safeExternalUrl, validExternalUrl } from '../../lib/api';
import type { Proposal } from '../../types/api';

function FreelancerAvatar({
  userId,
  name,
  profilePictureUrl,
  deleted,
}: {
  userId: number;
  name: string;
  profilePictureUrl?: string | null;
  deleted?: boolean;
}) {
  const directUrl = deleted ? null : validExternalUrl(profilePictureUrl);
  const { data: fetchedUrl } = useQuery<string>({
    queryKey: ['user-avatar', userId],
    queryFn: () => apiFetch<string>(`/api/users/${userId}/avatar`),
    enabled: Boolean(userId) && !deleted && !directUrl,
    staleTime: 300_000,
  });

  const fallback = avatarFallback(name, 80);
  const src = directUrl || validExternalUrl(fetchedUrl) || fallback;

  return (
    <img
      src={src}
      alt={name}
      onError={(e) => {
        if (e.currentTarget.dataset.fallback) return;
        e.currentTarget.dataset.fallback = '1';
        e.currentTarget.src = fallback;
      }}
      className="h-9 w-9 shrink-0 rounded-full object-cover"
    />
  );
}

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
              <tr className="border-b border-line bg-surface-sunken/70 text-xs uppercase text-fg-muted">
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
                  <td colSpan={7} className="py-10 text-center text-fg-muted">
                    No Job ID provided.
                  </td>
                </tr>
              ) : isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-fg-muted">
                    Loading proposals...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-danger-500">
                    Error: {error instanceof Error ? error.message : 'Failed to load proposals'}
                  </td>
                </tr>
              ) : proposals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-fg-muted">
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
                    <tr key={p.id} className="border-b border-line-subtle">
                      <td className="px-5 py-4">
                        <Link
                          to={`/client/view-freelancer?userId=${p.freelancer.id}`}
                          className="flex items-center gap-3 hover:underline"
                        >
                          <FreelancerAvatar
                            userId={p.freelancer.id}
                            name={name}
                            profilePictureUrl={p.freelancer.profilePictureUrl}
                            deleted={Boolean(p.freelancer.deletedAt)}
                          />
                          <div>
                            <div className="font-bold text-brand">{name}</div>
                            {p.freelancer.email && <div className="text-xs text-fg-subtle">{p.freelancer.email}</div>}
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-4 font-bold">Rs {p.bidAmount}</td>
                      <td className="px-4 py-4">{p.deliveryTime}</td>
                      <td className="max-w-xs px-4 py-4 text-fg-muted">
                        {p.coverLetter.length > 100 ? `${p.coverLetter.slice(0, 100)}...` : p.coverLetter}
                      </td>
                      <td className="px-4 py-4 text-xs text-fg-tertiary">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-4">
                        {attachments.length === 0 ? (
                          <span className="text-xs text-fg-subtle">None</span>
                        ) : (
                          <div className="space-y-1">
                            {attachments.map((url, idx) => (
                              <a
                                key={idx}
                                href={safeExternalUrl(url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-xs font-bold text-brand hover:underline"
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
                            className="rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-on-brand"
                          >
                            Contact
                          </Link>
                          {p.status === 'ACCEPTED' ? (
                            <span className="rounded-full bg-success-100 px-3 py-1 text-xs font-bold text-success-700">
                              Hired
                            </span>
                          ) : p.status === 'DECLINED' ? (
                            <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-bold text-fg-tertiary">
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
                              className="cursor-pointer rounded-full border border-brand px-3.5 py-1.5 text-xs font-bold text-fg hover:bg-brand hover:text-on-brand"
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
