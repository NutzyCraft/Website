import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Globe, Info, Loader2, ShieldCheck, Sparkles, User } from 'lucide-react';
import { FreelancerPortfolioSection } from '@/components/freelancer/FreelancerPortfolioSection';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { apiFetch, avatarFallback, formatCurrencyLkr, safeExternalUrl } from '@/lib/api';
import type { ClientPublicDTO, FreelancerDTO } from '@/types/api';

export function AdminViewProfilePage() {
  const [searchParams] = useSearchParams();
  const userId = searchParams.get('userId') || '';
  const role = (searchParams.get('role') || '').toUpperCase();

  const isClient = role === 'CLIENT';
  const isFreelancer = role === 'FREELANCER';

  const clientQuery = useQuery<ClientPublicDTO>({
    queryKey: ['admin', 'profile', 'client', userId],
    queryFn: () => apiFetch<ClientPublicDTO>(`/api/clients/user/${userId}`),
    enabled: Boolean(userId && isClient),
  });

  const freelancerQuery = useQuery<FreelancerDTO>({
    queryKey: ['admin', 'profile', 'freelancer', userId],
    queryFn: () => apiFetch<FreelancerDTO>(`/api/freelancers/user/${userId}`),
    enabled: Boolean(userId && isFreelancer),
  });

  const isLoading = isClient ? clientQuery.isLoading : freelancerQuery.isLoading;
  const error = isClient ? clientQuery.error : freelancerQuery.error;
  const client = clientQuery.data;
  const freelancer = freelancerQuery.data;

  const fullName = isClient
    ? client?.companyName || client?.contactPerson || client?.user?.fullName || 'Client'
    : freelancer?.user?.fullName || 'Freelancer';
  const subtitle = isClient ? client?.industry || 'Client Account' : freelancer?.title || 'Freelancer Account';
  const avatar = isClient
    ? safeExternalUrl(client?.profileImage) ||
      safeExternalUrl(client?.user?.profilePictureUrl) ||
      avatarFallback(fullName, 140)
    : safeExternalUrl(freelancer?.profileImage) ||
      safeExternalUrl(freelancer?.user?.profilePictureUrl) ||
      avatarFallback(fullName, 140);
  const banner = safeExternalUrl(isClient ? client?.bannerImage : freelancer?.bannerImage);
  const bio = isClient ? client?.description : freelancer?.bio;

  return (
    <DashboardLayout
      role="ADMIN"
      title="User Profile Inspection"
      subtitle={`Viewing ${role || 'USER'} account details`}
      actions={
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-line-warm/20 bg-surface/80 text-xs font-bold text-fg-strong hover:bg-surface"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Users
        </Link>
      }
    >
      {!userId || (!isClient && !isFreelancer) ? (
        <div className="glass-panel p-8 text-center text-danger-600 font-semibold">
          Invalid profile parameters (`userId` and `role=CLIENT|FREELANCER` required).
        </div>
      ) : isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading profile...
        </div>
      ) : error ? (
        <div className="glass-panel p-8 text-center text-danger-600 font-semibold">
          Failed to load profile for user #{userId}.
        </div>
      ) : (
        <div className="max-w-4xl space-y-6">
          <div className="glass-panel overflow-hidden">
            <div className="h-44 bg-gradient-to-r from-brand-strong/25 via-brand-tint-amber/20 to-brand-tint-rose/20">
              {banner && <img src={banner} alt="Banner" className="w-full h-full object-cover" />}
            </div>
            <div className="p-6 flex flex-wrap items-end gap-5 -mt-14 relative">
              <img
                src={avatar}
                alt={fullName}
                className="w-24 h-24 rounded-full object-cover border-4 border-line-glass shadow-md bg-surface"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-extrabold text-fg-strong">{fullName}</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-ink text-on-brand text-[11px] font-extrabold">
                    {role}
                  </span>
                  {isFreelancer && freelancer && (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                        freelancer.kycVerified
                          ? 'bg-success-100 text-success-800'
                          : 'bg-warning-100 text-warning-800'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {freelancer.kycVerified ? 'KYC Verified' : 'Unverified'}
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-brand-strong">{subtitle}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 glass-panel p-6 space-y-3">
              <h3 className="text-base font-extrabold text-fg-strong flex items-center gap-2">
                <User className="w-4 h-4 text-brand-strong" /> About
              </h3>
              <p className="text-sm text-fg/80 whitespace-pre-line leading-relaxed">
                {bio || 'No biography or description available.'}
              </p>
            </div>

            <div className="space-y-6">
              <div className="glass-panel p-6 space-y-2.5 text-sm">
                <h3 className="text-base font-extrabold text-fg-strong flex items-center gap-2">
                  <Info className="w-4 h-4 text-brand-strong" /> Details
                </h3>
                {isClient && client && (
                  <div className="space-y-1.5 text-xs text-fg/80">
                    <div>
                      <strong>Email:</strong> {client.user?.email || 'N/A'}
                    </div>
                    <div>
                      <strong>Contact:</strong> {client.contactPerson || 'N/A'}
                    </div>
                    <div>
                      <strong>Billing:</strong> {client.billingAddress || 'N/A'}
                    </div>
                    {client.website && safeExternalUrl(client.website) && (
                      <a
                        href={safeExternalUrl(client.website)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-brand-strong font-bold hover:underline"
                      >
                        <Globe className="w-3.5 h-3.5" /> {client.website}
                      </a>
                    )}
                  </div>
                )}
                {isFreelancer && freelancer && (
                  <div className="space-y-1.5 text-xs text-fg/80">
                    <div>
                      <strong>Email:</strong> {freelancer.user?.email || 'N/A'}
                    </div>
                    <div>
                      <strong>Hourly Rate:</strong> {formatCurrencyLkr(freelancer.hourlyRate || 0)}/hr
                    </div>
                    <div>
                      <strong>Languages:</strong> {freelancer.languages || 'N/A'}
                    </div>
                    <div>
                      <strong>Work Style:</strong> {freelancer.workStyle || 'N/A'}
                    </div>
                  </div>
                )}
              </div>

              {isFreelancer && freelancer?.skills && freelancer.skills.length > 0 && (
                <div className="glass-panel p-6">
                  <h3 className="text-base font-extrabold text-fg-strong flex items-center gap-2 mb-3">
                    <Sparkles className="w-4 h-4 text-brand-strong" /> Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {freelancer.skills.map((s) => (
                      <span
                        key={s}
                        className="px-3 py-1 rounded-full bg-canvas border border-line-warm/15 text-xs font-bold text-fg-strong"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {isFreelancer && freelancer && (
            <FreelancerPortfolioSection mode="viewer" freelancerId={freelancer.id} title="Portfolio" />
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
