import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Edit, Globe, MapPin, Star } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { apiFetch, avatarFallback, validExternalUrl } from '../../lib/api';
import type { ClientProfileDTO } from '../../types/api';

export function ClientMyProfilePage() {
  const { data, isLoading } = useQuery({
    queryKey: ['client-me'],
    queryFn: () => apiFetch<ClientProfileDTO>('/api/clients/me'),
  });

  const client = data?.client;
  const user = client?.user;
  const displayName =
    (client?.companyName && client.companyName !== 'Freelancer Inc' ? client.companyName : null) ||
    client?.contactPerson ||
    user?.fullName ||
    'Client';

  const rawWebsite = client?.website;
  const websiteHref = rawWebsite
    ? validExternalUrl(rawWebsite.startsWith('http') ? rawWebsite : `https://${rawWebsite}`)
    : null;
  const bannerUrl = validExternalUrl(client?.bannerImage);
  const avatarUrl =
    validExternalUrl(client?.profileImage) ||
    validExternalUrl(user?.profilePictureUrl) ||
    avatarFallback(displayName, 200);

  return (
    <DashboardLayout
      role="CLIENT"
      title="My Profile"
      actions={
        <Link
          to="/client/settings"
          className="inline-flex items-center gap-2 rounded-full border-2 border-brand px-4 py-2 text-sm font-bold text-fg hover:bg-brand hover:text-on-brand"
        >
          <Edit className="h-4 w-4" /> Edit Profile
        </Link>
      }
    >
      {isLoading || !client ? (
        <div className="glass-card p-10 text-center text-sm text-fg-muted">Loading profile...</div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div
            className="h-44 w-full bg-gradient-to-r from-brand/40 to-brand-secondary/40"
            style={
              bannerUrl
                ? { backgroundImage: `url(${bannerUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                : undefined
            }
          />
          <div className="px-8 pb-8">
            <div className="-mt-14 mb-5 flex flex-wrap items-end justify-between gap-4">
              <div className="flex items-end gap-5">
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-28 w-28 rounded-full border-4 border-line-glass object-cover shadow-md"
                />
                <div className="pb-1">
                  <h2 className="font-heading text-2xl font-extrabold">{displayName}</h2>
                  <p className="text-sm font-semibold text-fg-muted">{client.industry || 'General'}</p>
                  <div className="mt-1 flex items-center gap-1 text-warning-500">
                    <Star className="h-4 w-4 fill-warning-400" />
                    <span className="text-xs font-bold text-fg-muted">({(data?.rating ?? 0).toFixed(1)})</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-6 flex flex-wrap gap-6 text-sm text-fg-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-brand" /> {client.billingAddress || 'Location not set'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-brand" />
                {rawWebsite && websiteHref ? (
                  <a href={websiteHref} target="_blank" rel="noopener noreferrer" className="font-bold text-brand hover:underline">
                    {rawWebsite}
                  </a>
                ) : (
                  'No website'
                )}
              </span>
            </div>

            <div className="mb-6 grid grid-cols-3 gap-4 rounded-2xl bg-surface-sunken p-5 text-center">
              <div>
                <div className="font-heading text-2xl font-extrabold">{data?.totalHires ?? 0}</div>
                <div className="text-xs font-bold text-fg-muted">Total Hires</div>
              </div>
              <div>
                <div className="font-heading text-2xl font-extrabold">Rs {(data?.totalSpent ?? 0).toFixed(2)}</div>
                <div className="text-xs font-bold text-fg-muted">Total Spent</div>
              </div>
              <div>
                <div className="font-heading text-2xl font-extrabold">{data?.memberSince ?? 2026}</div>
                <div className="text-xs font-bold text-fg-muted">Member Since</div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-heading text-lg font-extrabold">About</h3>
              <p className="whitespace-pre-line text-sm text-fg-muted">
                {client.description || 'No description provided.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
