import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Briefcase, Edit3, Globe, Layers, Loader2, Sparkles, Star } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { apiFetch, avatarFallback, formatCurrencyLkr, safeExternalUrl } from '@/lib/api';
import type { FreelancerMyProfileDTO, PortfolioItem } from '@/types/api';

export function FreelancerMyProfilePage() {
  const { data: freelancer, isLoading } = useQuery<FreelancerMyProfileDTO>({
    queryKey: ['freelancer', 'me'],
    queryFn: () => apiFetch<FreelancerMyProfileDTO>('/api/freelancers/me'),
  });

  const { data: portfolio = [] } = useQuery<PortfolioItem[]>({
    queryKey: ['portfolio'],
    queryFn: () => apiFetch<PortfolioItem[]>('/api/portfolio'),
  });

  const fullName = freelancer?.user?.fullName || 'Freelancer';
  const avatar =
    safeExternalUrl(freelancer?.profileImage) ||
    safeExternalUrl(freelancer?.user?.profilePictureUrl) ||
    avatarFallback(fullName, 160);
  const banner = safeExternalUrl(freelancer?.bannerImage);

  return (
    <DashboardLayout
      role="FREELANCER"
      title="My Profile"
      subtitle="Preview how clients see your freelance profile and portfolio"
      actions={
        <Link
          to="/freelancer/settings"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brown text-white text-sm font-bold hover:bg-brown-dark"
        >
          <Edit3 className="w-4 h-4" /> Edit Profile
        </Link>
      }
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-brown/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-caramel" /> Loading profile...
        </div>
      ) : !freelancer ? (
        <div className="glass-panel p-8 text-center text-brown/70">Freelancer profile not found.</div>
      ) : (
        <div className="space-y-6 max-w-5xl">
          {/* Header Banner & Avatar */}
          <div className="glass-panel overflow-hidden">
            <div className="h-44 bg-gradient-to-r from-sky-100 via-caramel/20 to-amber-100">
              {banner && <img src={banner} alt="Banner" className="w-full h-full object-cover" />}
            </div>
            <div className="p-6 sm:p-8 flex flex-wrap items-end justify-between gap-4 -mt-14 relative">
              <div className="flex flex-wrap items-end gap-5">
                <img
                  src={avatar}
                  alt={fullName}
                  className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-md bg-white"
                />
                <div className="pt-10 sm:pt-0">
                  <h2 className="text-2xl font-extrabold text-brown-dark">{fullName}</h2>
                  <p className="text-sm font-bold text-caramel">{freelancer.title || 'Independent Freelancer'}</p>
                  <div className="flex flex-wrap items-center gap-4 mt-2 text-xs font-bold text-brown/70">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                      {freelancer.rating ? Number(freelancer.rating).toFixed(1) : 'New Talent'}
                    </span>
                    <span className="text-brown-dark text-base font-extrabold">
                      {formatCurrencyLkr(freelancer.hourlyRate || 0)}
                      <span className="text-xs font-semibold text-brown/60">/hr</span>
                    </span>
                  </div>
                </div>
              </div>
              <Link
                to={`/freelancer/profile/${freelancer.id}`}
                className="px-4 py-2 rounded-xl border border-brown/20 bg-white/80 text-xs font-bold text-brown-dark hover:bg-white"
              >
                View Public Link
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Main */}
            <div className="lg:col-span-2 space-y-6">
              <div className="glass-panel p-6 space-y-4">
                <h3 className="text-base font-extrabold text-brown-dark">About Me</h3>
                <p className="text-sm text-brown/80 whitespace-pre-line leading-relaxed">
                  {freelancer.bio || 'No bio provided yet. Add a bio in Settings to attract more clients.'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-brown/10 text-sm">
                  <div className="flex items-center gap-2 text-brown/80">
                    <Globe className="w-4 h-4 text-caramel shrink-0" />
                    <span>
                      <strong>Languages:</strong> {freelancer.languages || 'Not specified'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-brown/80">
                    <Layers className="w-4 h-4 text-caramel shrink-0" />
                    <span>
                      <strong>Work Style:</strong> {freelancer.workStyle || 'Not specified'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="glass-panel p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-extrabold text-brown-dark flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-caramel" /> Featured Platform Portfolio
                  </h3>
                  <Link to="/portfolio" className="text-xs font-bold text-caramel hover:underline">
                    Full Showcase
                  </Link>
                </div>
                {portfolio.length === 0 ? (
                  <p className="text-sm text-brown/60">No portfolio items available.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {portfolio.slice(0, 4).map((item, idx) => (
                      <div key={idx} className="rounded-xl border border-brown/10 bg-white/75 p-4 space-y-2">
                        {item.imageUrl && safeExternalUrl(item.imageUrl) && (
                          <img
                            src={safeExternalUrl(item.imageUrl)}
                            alt={item.title}
                            className="w-full h-32 object-cover rounded-lg"
                          />
                        )}
                        <h4 className="font-extrabold text-sm text-brown-dark">{item.title}</h4>
                        {item.description && <p className="text-xs text-brown/65 line-clamp-2">{item.description}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="space-y-6">
              <div className="glass-panel p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-extrabold text-brown-dark flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-caramel" /> Skills
                  </h3>
                  <Link to="/freelancer/settings" className="text-xs font-bold text-caramel hover:underline">
                    Edit
                  </Link>
                </div>
                {!freelancer.skills?.length ? (
                  <p className="text-xs text-brown/60">No skills listed yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {freelancer.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-full bg-cream border border-brown/15 text-xs font-bold text-brown-dark"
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
