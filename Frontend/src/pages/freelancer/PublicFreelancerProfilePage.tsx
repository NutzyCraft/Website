import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Globe, Layers, Loader2, Lock, MessageSquare, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { FreelancerPortfolioSection } from '@/components/freelancer/FreelancerPortfolioSection';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, avatarFallback, formatCurrencyLkr, validExternalUrl } from '@/lib/api';
import type { FreelancerDTO } from '@/types/api';

export function PublicFreelancerProfilePage() {
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const { backendUser, isLoaded, isSignedIn, isSyncing } = useAuth();

  const id = paramId || searchParams.get('id') || '';
  const userId = searchParams.get('userId') || '';

  const { data: freelancer, isLoading, error } = useQuery<FreelancerDTO>({
    queryKey: ['freelancer', 'public', id || userId],
    queryFn: () =>
      userId
        ? apiFetch<FreelancerDTO>(`/api/freelancers/user/${userId}`)
        : apiFetch<FreelancerDTO>(`/api/freelancers/${id}`),
    enabled: Boolean(id || userId),
  });

  const fullName = freelancer?.user?.fullName || 'Freelancer';
  const avatar =
    validExternalUrl(freelancer?.profileImage) ||
    validExternalUrl(freelancer?.user?.profilePictureUrl) ||
    avatarFallback(fullName, 160);
  const banner = validExternalUrl(freelancer?.bannerImage);

  const msgBase = backendUser?.role === 'CLIENT' ? '/client/messages' : '/freelancer/messages';

  return (
    <PublicLayout hideHeader>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <Link
          to={
            backendUser?.role === 'CLIENT'
              ? '/client/find-freelancer'
              : backendUser?.role === 'FREELANCER'
                ? '/freelancer/my-profile'
                : '/'
          }
          className="inline-flex items-center gap-1.5 text-sm font-bold text-fg/75 hover:text-fg-strong mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>

        {isLoading ? (
          <div className="glass-panel p-14 flex items-center justify-center gap-2 text-fg/70 font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading freelancer profile...
          </div>
        ) : error || !freelancer ? (
          <div className="glass-panel p-10 text-center text-fg/70">Freelancer profile could not be loaded.</div>
        ) : (
          <div className="space-y-6">
            {!freelancer.kycVerified && (
              <div className="rounded-2xl border border-warning-200 bg-warning-50/90 p-4 flex items-center gap-3 text-xs font-semibold text-warning-900">
                <Lock className="w-4 h-4 text-warning-600 shrink-0" />
                <span>
                  Preview only — this profile is not public to clients until identity verification (KYC) is approved by an admin.
                </span>
              </div>
            )}
            <div className="glass-panel overflow-hidden">
              <div className="h-48 bg-gradient-to-r from-info-100 via-brand-strong/20 to-warning-100">
                {banner && <img src={banner} alt="Banner" className="w-full h-full object-cover" />}
              </div>
              <div className="p-6 sm:p-8 flex flex-wrap items-end justify-between gap-4 -mt-14 relative">
                <div className="flex flex-wrap items-end gap-5">
                  <img
                    src={avatar}
                    alt={fullName}
                    className="w-28 h-28 rounded-full object-cover border-4 border-line-glass shadow-md bg-surface"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-extrabold text-fg-strong">{fullName}</h1>
                      {freelancer.kycVerified && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-100 text-success-800 text-[11px] font-extrabold">
                          <ShieldCheck className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-brand-strong">{freelancer.title || 'Freelancer'}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs font-bold text-fg/70">
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-4 h-4 text-warning-500 fill-warning-400" />
                        {freelancer.rating ? Number(freelancer.rating).toFixed(1) : 'New'}
                      </span>
                      <span className="text-base font-extrabold text-fg-strong">
                        {formatCurrencyLkr(freelancer.hourlyRate || 0)}/hr
                      </span>
                    </div>
                  </div>
                </div>

                {freelancer.user?.id && backendUser && backendUser.id !== freelancer.user.id && (
                  <Link
                    to={`${msgBase}?userId=${freelancer.user.id}&name=${encodeURIComponent(fullName)}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover shadow-sm"
                  >
                    <MessageSquare className="w-4 h-4" /> Contact Freelancer
                  </Link>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 glass-panel p-6 space-y-4">
                <h2 className="text-lg font-extrabold text-fg-strong">Overview & Bio</h2>
                <p className="text-sm text-fg/80 whitespace-pre-line leading-relaxed">
                  {freelancer.bio || 'No biography available.'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-line-warm/10 text-sm">
                  <div className="flex items-center gap-2 text-fg/80">
                    <Globe className="w-4 h-4 text-brand-strong" />
                    <span>
                      <strong>Languages:</strong> {freelancer.languages || 'Not specified'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-fg/80">
                    <Layers className="w-4 h-4 text-brand-strong" />
                    <span>
                      <strong>Work Style:</strong> {freelancer.workStyle || 'Not specified'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="glass-panel p-6">
                <h2 className="text-lg font-extrabold text-fg-strong flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-brand-strong" /> Skills
                </h2>
                {!freelancer.skills?.length ? (
                  <p className="text-xs text-fg/60">No skills listed.</p>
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

            <FreelancerPortfolioSection
              mode="viewer"
              freelancerId={freelancer.id}
              isAuthChecking={!isLoaded || isSyncing}
              requireAuthPrompt={isLoaded && !isSyncing && (!isSignedIn || !backendUser)}
              title="Portfolio"
            />
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
