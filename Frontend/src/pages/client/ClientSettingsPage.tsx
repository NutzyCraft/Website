import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, ImagePlus, Loader2, Save, Trash2, AlertTriangle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch, apiUploadFile, avatarFallback, safeExternalUrl } from '@/lib/api';
import type { ClientProfileDTO } from '@/types/api';

export function ClientSettingsPage() {
  const queryClient = useQueryClient();
  const { backendUser, signOut, syncWithBackend } = useAuth();
  const { alert, confirm, prompt, toast } = useNotify();

  const { data: profile, isLoading } = useQuery<ClientProfileDTO>({
    queryKey: ['client', 'me'],
    queryFn: () => apiFetch<ClientProfileDTO>('/api/clients/me'),
  });

  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState('');
  const [description, setDescription] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [bannerImage, setBannerImage] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  useEffect(() => {
    if (!profile?.client) return;
    const c = profile.client;
    setCompanyName(c.companyName || '');
    setContactPerson(c.contactPerson || c.user?.fullName || '');
    setBillingAddress(c.billingAddress || '');
    setWebsite(c.website || '');
    setIndustry(c.industry || '');
    setDescription(c.description || '');
    setProfileImage(c.profileImage || c.user?.profilePictureUrl || '');
    setBannerImage(c.bannerImage || '');
  }, [profile]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch<ClientProfileDTO>('/api/clients/me', {
        method: 'PUT',
        body: JSON.stringify({
          companyName,
          contactPerson,
          billingAddress,
          website,
          industry,
          description,
          profileImage,
          bannerImage,
        }),
      }),
    onSuccess: async () => {
      toast('Profile settings saved!', 'success');
      await queryClient.invalidateQueries({ queryKey: ['client', 'me'] });
      await syncWithBackend();
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    },
  });

  const handleUpload = async (file: File, target: 'avatar' | 'banner') => {
    try {
      if (target === 'avatar') setUploadingAvatar(true);
      else setUploadingBanner(true);
      const url = await apiUploadFile(file);
      if (target === 'avatar') setProfileImage(url);
      else setBannerImage(url);
      toast(`${target === 'avatar' ? 'Profile photo' : 'Cover banner'} uploaded. Save changes to apply.`, 'success');
    } catch (err) {
      await alert(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      if (target === 'avatar') setUploadingAvatar(false);
      else setUploadingBanner(false);
    }
  };

  const handleDeleteAccount = async () => {
    const ok = await confirm(
      'Deleting your account is permanent. All active projects must be closed first. Continue?',
      'warning',
    );
    if (!ok) return;
    const typed = await prompt('Type DELETE in all caps to permanently delete your account:', '', 'warning');
    if (typed !== 'DELETE') {
      toast('Account deletion cancelled.', 'info');
      return;
    }
    try {
      await apiFetch('/api/users/account', { method: 'DELETE' });
      await alert('Your account has been deleted.', 'info');
      await signOut();
    } catch (err) {
      await alert(err instanceof Error ? err.message : 'Failed to delete account.', 'error');
    }
  };

  const displayName = contactPerson || companyName || backendUser?.fullName || 'Client';

  return (
    <DashboardLayout
      role="CLIENT"
      title="Client Settings"
      subtitle="Manage your company profile, brand assets, and account preferences"
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center text-fg/70 font-semibold gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading profile settings...
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-6 max-w-4xl"
        >
          {/* Banner & Avatar */}
          <div className="glass-panel overflow-hidden">
            <div className="relative h-44 bg-gradient-to-r from-brand-strong/25 via-brand-tint-amber/20 to-brand-tint-rose/20">
              {bannerImage && safeExternalUrl(bannerImage) && (
                <img src={safeExternalUrl(bannerImage)} alt="Company Banner" className="w-full h-full object-cover" />
              )}
              <div className="absolute bottom-3 right-3 flex gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface/90 text-xs font-bold text-fg shadow hover:bg-surface">
                  {uploadingBanner ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                  Upload Banner
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f, 'banner');
                    }}
                  />
                </label>
                {bannerImage && (
                  <button
                    type="button"
                    onClick={() => setBannerImage('')}
                    className="px-2.5 py-1.5 rounded-xl bg-surface/90 text-xs font-bold text-danger-600 shadow hover:bg-surface"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="p-6 flex flex-wrap items-center gap-5 -mt-12 relative">
              <div className="relative">
                <img
                  src={safeExternalUrl(profileImage) || avatarFallback(displayName, 96)}
                  alt={displayName}
                  className="w-24 h-24 rounded-full object-cover border-4 border-line-glass shadow-md bg-surface"
                />
                <label className="cursor-pointer absolute bottom-0 right-0 w-8 h-8 rounded-full bg-brand-ink text-on-brand flex items-center justify-center shadow hover:bg-brand-ink-hover">
                  {uploadingAvatar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f, 'avatar');
                    }}
                  />
                </label>
              </div>
              <div className="pt-10 sm:pt-8">
                <h2 className="text-lg font-extrabold text-fg-strong">{companyName || displayName}</h2>
                <p className="text-sm text-fg/65">{backendUser?.email}</p>
              </div>
            </div>
          </div>

          {/* Company Details */}
          <div className="glass-panel p-6 sm:p-8 space-y-5">
            <h3 className="text-base font-extrabold text-fg-strong border-b border-line-warm/10 pb-3">
              Company & Contact Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Company Name</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Studio Pvt Ltd"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/80 text-fg-strong text-sm focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Contact Person</label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="Primary contact name"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/80 text-fg-strong text-sm focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Industry</label>
                <input
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g., E-Commerce, FinTech, Media"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/80 text-fg-strong text-sm focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Website</label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/80 text-fg-strong text-sm focus:outline-none focus:border-brand-strong"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-fg-strong mb-1.5">Billing Address</label>
              <input
                type="text"
                value={billingAddress}
                onChange={(e) => setBillingAddress(e.target.value)}
                placeholder="Street, City, Postal Code, Sri Lanka"
                className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/80 text-fg-strong text-sm focus:outline-none focus:border-brand-strong"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-fg-strong mb-1.5">About Company</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell freelancers about your company, team culture, and typical projects..."
                className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/80 text-fg-strong text-sm focus:outline-none focus:border-brand-strong"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover disabled:opacity-60 shadow-sm cursor-pointer"
              >
                {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Changes
              </button>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="glass-panel p-6 border-danger-200 bg-danger-50/40 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-danger-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-extrabold text-danger-800">Delete Account</h4>
                <p className="text-xs text-danger-700/80">
                  Permanently deactivate and remove your Nutzy Craft client account.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-danger-600 text-on-brand text-xs font-bold hover:bg-danger-solid-hover cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Account
            </button>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
}
