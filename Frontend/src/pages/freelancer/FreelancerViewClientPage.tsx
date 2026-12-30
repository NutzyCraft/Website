import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Building2, Globe, Loader2, MapPin, MessageSquare } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { apiFetch, avatarFallback, validExternalUrl } from '@/lib/api';
import type { ClientPublicDTO } from '@/types/api';

export function FreelancerViewClientPage() {
  const [searchParams] = useSearchParams();
  const clientId = searchParams.get('id') || '';

  const { data: client, isLoading, error } = useQuery<ClientPublicDTO>({
    queryKey: ['client', 'user', clientId],
    queryFn: () => apiFetch<ClientPublicDTO>(`/api/clients/user/${clientId}`),
    enabled: Boolean(clientId),
  });

  const displayName =
    client?.companyName || client?.contactPerson || client?.user?.fullName || 'Client';
  const avatar =
    validExternalUrl(client?.profileImage) ||
    validExternalUrl(client?.user?.profilePictureUrl) ||
    avatarFallback(displayName, 140);
  const banner = validExternalUrl(client?.bannerImage);
  const safeWebsite = validExternalUrl(client?.website);

  return (
    <DashboardLayout
      role="FREELANCER"
      title="Client Profile"
      subtitle="View company details and contact information"
      actions={
        <Link
          to="/freelancer/find-jobs"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-line-warm/20 bg-surface/80 text-xs font-bold text-fg-strong hover:bg-surface"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Jobs
        </Link>
      }
    >
      {!clientId ? (
        <div className="glass-panel p-8 text-center text-fg/70">No client ID specified.</div>
      ) : isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading client profile...
        </div>
      ) : error || !client ? (
        <div className="glass-panel p-8 text-center text-danger-600 font-semibold">Client profile not found.</div>
      ) : (
        <div className="max-w-4xl space-y-6">
          <div className="glass-panel overflow-hidden">
            <div className="h-44 bg-gradient-to-r from-brand-strong/25 via-brand-tint-amber/20 to-brand-tint-rose/20">
              {banner && <img src={banner} alt="Banner" className="w-full h-full object-cover" />}
            </div>
            <div className="p-6 sm:p-8 flex flex-wrap items-end justify-between gap-4 -mt-14 relative">
              <div className="flex flex-wrap items-end gap-5">
                <img
                  src={avatar}
                  alt={displayName}
                  className="w-24 h-24 rounded-full object-cover border-4 border-line-glass shadow-md bg-surface"
                />
                <div>
                  <h2 className="text-2xl font-extrabold text-fg-strong">{displayName}</h2>
                  {client.industry && <p className="text-sm font-bold text-brand-strong">{client.industry}</p>}
                  {client.contactPerson && (
                    <p className="text-xs text-fg/65 mt-0.5">Contact: {client.contactPerson}</p>
                  )}
                </div>
              </div>

              {client.user?.id && (
                <Link
                  to={`/freelancer/messages?userId=${client.user.id}&name=${encodeURIComponent(displayName)}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover"
                >
                  <MessageSquare className="w-4 h-4" /> Message Client
                </Link>
              )}
            </div>
          </div>

          <div className="glass-panel p-6 sm:p-8 space-y-4">
            <h3 className="text-base font-extrabold text-fg-strong flex items-center gap-2">
              <Building2 className="w-4 h-4 text-brand-strong" /> About Client
            </h3>
            <p className="text-sm text-fg/80 whitespace-pre-line leading-relaxed">
              {client.description || 'No company description provided yet.'}
            </p>
            <div className="flex flex-wrap gap-6 pt-3 border-t border-line-warm/10 text-sm text-fg/75">
              {safeWebsite && (
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-brand-strong hover:underline"
                >
                  <Globe className="w-4 h-4" /> {client.website}
                </a>
              )}
              {client.billingAddress && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-brand-strong" /> {client.billingAddress}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
