import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Edit3, Globe, Layers, Loader2, Lock, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { FreelancerPortfolioSection } from '@/components/freelancer/FreelancerPortfolioSection';
import { KycStatusBanner, normalizeKycStatus } from '@/components/freelancer/KycStatusBanner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { apiFetch, avatarFallback, formatCurrencyLkr, validExternalUrl } from '@/lib/api';
import type { FreelancerMyProfileDTO } from '@/types/api';

export function FreelancerMyProfilePage() {
  const { data: freelancer, isLoading } = useQuery<FreelancerMyProfileDTO>({
    queryKey: ['freelancer', 'me'],
    queryFn: () => apiFetch<FreelancerMyProfileDTO>('/api/freelancers/me'),
  });

  const fullName = freelancer?.user?.fullName || 'Freelancer';
  const avatar =
    validExternalUrl(freelancer?.profileImage) ||
    validExternalUrl(freelancer?.user?.profilePictureUrl) ||
    avatarFallback(fullName, 160);
  const banner = validExternalUrl(freelancer?.bannerImage);

  return (
    <DashboardLayout
      role="FREELANCER"
      title="My Profile"
      subtitle="Preview how clients see your freelance profile and portfolio"
      actions={
        <Link
          to="/freelancer/settings"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover"
        >
          <Edit3 className="w-4 h-4" /> Edit Profile
        </Link>
      }
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading profile...
        </div>
      ) : !freelancer ? (
        <div className="glass-panel p-8 text-center text-fg/70">Freelancer profile not found.</div>
      ) : (
        <div className="space-y-6 max-w-5xl">
          <KycStatusBanner
            status={freelancer.kycStatus}
            rejectionReason={freelancer.kycRejectionReason}
            dismissed={freelancer.kycBannerDismissed}
          />

          {/* Header Banner & Avatar */}
          <div className="glass-panel overflow-hidden">
            <div className="h-44 bg-gradient-to-r from-info-100 via-brand-strong/20 to-warning-100">
              {banner && <img src={banner} alt="Banner" className="w-full h-full object-cover" />}
            </div>
            <div className="p-6 sm:p-8 flex flex-wrap items-end justify-between gap-4 -mt-14 relative">
              <div className="flex flex-wrap items-end gap-5">
                <img
                  src={avatar}
                  alt={fullName}
                  className="w-28 h-28 rounded-full object-cover border-4 border-line-glass shadow-md bg-surface"
                />
                <div className="pt-10 sm:pt-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-extrabold text-fg-strong">{fullName}</h2>
                    {normalizeKycStatus(freelancer.kycStatus) === 'APPROVED' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-100 text-success-800 text-[11px] font-extrabold">
                        <ShieldCheck className="w-3.5 h-3.5" /> Verified &amp; Public
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning-100 text-warning-800 text-[11px] font-extrabold">
                        <Lock className="w-3 h-3" /> Not Public Yet
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-brand-strong">{freelancer.title || 'Independent Freelancer'}</p>
                  <div className="flex flex-wrap items-center gap-4 mt-2 text-xs font-bold text-fg/70">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-4 h-4 text-warning-500 fill-warning-400" />
                      {freelancer.rating ? Number(freelancer.rating).toFixed(1) : 'New Talent'}
                    </span>
                    <span className="text-fg-strong text-base font-extrabold">
                      {formatCurrencyLkr(freelancer.hourlyRate || 0)}
                      <span className="text-xs font-semibold text-fg/60">/hr</span>
                    </span>
                  </div>
                </div>
              </div>
              <Link
                to={`/freelancer/profile/${freelancer.id}`}
                className="px-4 py-2 rounded-xl border border-line-warm/20 bg-surface/80 text-xs font-bold text-fg-strong hover:bg-surface"
              >
                View Public Link
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Main */}
            <div className="lg:col-span-2 space-y-6">
              <div className="glass-panel p-6 space-y-4">
                <h3 className="text-base font-extrabold text-fg-strong">About Me</h3>
                <p className="text-sm text-fg/80 whitespace-pre-line leading-relaxed">
                  {freelancer.bio || 'No bio provided yet. Add a bio in Settings to attract more clients.'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-line-warm/10 text-sm">
                  <div className="flex items-center gap-2 text-fg/80">
                    <Globe className="w-4 h-4 text-brand-strong shrink-0" />
                    <span>
                      <strong>Languages:</strong> {freelancer.languages || 'Not specified'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-fg/80">
                    <Layers className="w-4 h-4 text-brand-strong shrink-0" />
                    <span>
                      <strong>Work Style:</strong> {freelancer.workStyle || 'Not specified'}
                    </span>
                  </div>
                </div>
              </div>

              <FreelancerPortfolioSection mode="owner" title="My Portfolio" />
            </div>

            {/* Right Sidebar */}
            <div className="space-y-6">
              <div className="glass-panel p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-extrabold text-fg-strong flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-brand-strong" /> Skills
                  </h3>
                  <Link to="/freelancer/settings" className="text-xs font-bold text-brand-strong hover:underline">
                    Edit
                  </Link>
                </div>
                {!freelancer.skills?.length ? (
                  <p className="text-xs text-fg/60">No skills listed yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {freelancer.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-full bg-canvas border border-line-warm/15 text-xs font-bold text-fg-strong"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
