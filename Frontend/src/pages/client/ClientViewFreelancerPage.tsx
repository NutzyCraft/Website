import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MessageSquare, ShieldCheck, Star } from 'lucide-react';
import { FreelancerPortfolioSection } from '../../components/freelancer/FreelancerPortfolioSection';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { apiFetch, avatarFallback, safeExternalUrl } from '../../lib/api';
import type { FreelancerDTO } from '../../types/api';

export function ClientViewFreelancerPage() {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id');
  const userId = searchParams.get('userId');
  const navigate = useNavigate();

  const endpoint = id ? `/api/freelancers/${id}` : userId ? `/api/freelancers/user/${userId}` : null;

  const { data: freelancer, isLoading, isError } = useQuery({
    queryKey: ['freelancer-public', id, userId],
    queryFn: () => apiFetch<FreelancerDTO>(endpoint!),
    enabled: Boolean(endpoint),
  });

  const name = freelancer?.user?.fullName || 'Unknown';
  const img = freelancer?.profileImage || freelancer?.user?.profilePictureUrl;

  return (
    <DashboardLayout role="CLIENT" title="Freelancer Profile">
      {!endpoint ? (
        <div className="glass-card p-8 text-center text-sm text-fg-muted">No freelancer ID provided.</div>
      ) : isLoading ? (
        <div className="glass-card p-8 text-center text-sm text-fg-muted">Loading profile...</div>
      ) : isError || !freelancer ? (
        <div className="glass-card p-8 text-center text-sm text-danger-500">Failed to load profile.</div>
      ) : (
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="glass-card p-8">
            <div className="flex flex-wrap items-center justify-between gap-6 border-b border-line-subtle pb-6">
              <div className="flex items-center gap-5">
                <img
                  src={img ? safeExternalUrl(img) : avatarFallback(name, 200)}
                  alt={name}
                  className="h-24 w-24 rounded-full object-cover shadow-md"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-2xl font-extrabold">{name}</h2>
                    {freelancer.kycVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success-100 px-2.5 py-0.5 text-[11px] font-extrabold text-success-800">
                        <ShieldCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-fg-muted">{freelancer.title || 'Freelancer'}</p>
                  <div className="mt-2 flex items-center gap-4 text-sm">
                    <span className="font-extrabold text-brand">Rs {freelancer.hourlyRate ?? 0}/hr</span>
                    <span className="inline-flex items-center gap-1 font-bold text-warning-500">
                      <Star className="h-4 w-4 fill-warning-400" /> ({freelancer.rating ?? 0})
                    </span>
                  </div>
                </div>
              </div>

              {freelancer.user?.id && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/client/messages?userId=${freelancer.user!.id}&name=${encodeURIComponent(name)}`)
                  }
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-on-brand"
                >
                  <MessageSquare className="h-4 w-4" /> Message
                </button>
              )}
            </div>

            <div className="mt-6 space-y-6">
              <div>
                <h3 className="mb-2 font-heading text-lg font-extrabold">About</h3>
                <p className="whitespace-pre-line text-sm text-fg-muted">{freelancer.bio || 'No bio provided.'}</p>
              </div>
              <div>
                <h3 className="mb-2 font-heading text-lg font-extrabold">Skills</h3>
                {freelancer.skills?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {freelancer.skills.map((s) => (
                      <span key={s} className="rounded-full bg-info-50 px-3.5 py-1 text-xs font-bold text-info-800">
                        {s}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-sm text-fg-subtle">No skills listed.</span>
                )}
              </div>
            </div>
          </div>

          <FreelancerPortfolioSection mode="viewer" freelancerId={freelancer.id} title="Portfolio" />
        </div>
      )}
    </DashboardLayout>
  );
}
