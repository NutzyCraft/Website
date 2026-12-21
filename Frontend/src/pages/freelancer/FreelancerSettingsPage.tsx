import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  Camera,
  ImagePlus,
  Loader2,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { KycStatusBanner, normalizeKycStatus } from '@/components/freelancer/KycStatusBanner';
import { useAuth } from '@/context/AuthContext';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch, apiUploadFile, avatarFallback, safeExternalUrl } from '@/lib/api';
import type { FreelancerMyProfileDTO } from '@/types/api';

export function FreelancerSettingsPage() {
  const queryClient = useQueryClient();
  const { backendUser, signOut, syncWithBackend } = useAuth();
  const { alert, confirm, prompt, toast } = useNotify();

  const { data: profile, isLoading } = useQuery<FreelancerMyProfileDTO>({
    queryKey: ['freelancer', 'me'],
    queryFn: () => apiFetch<FreelancerMyProfileDTO>('/api/freelancers/me'),
  });

  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [bio, setBio] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [languages, setLanguages] = useState('');
  const [workStyle, setWorkStyle] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankBranchCode, setBankBranchCode] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [bannerImage, setBannerImage] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.user?.fullName || '');
    setTitle(profile.title || '');
    setHourlyRate(profile.hourlyRate ? String(profile.hourlyRate) : '');
    setBio(profile.bio || '');
    setSkillsText((profile.skills || []).join(', '));
    setLanguages(profile.languages || '');
    setWorkStyle(profile.workStyle || '');
    setBankName(profile.bankName || '');
    setBankBranchCode(profile.bankBranchCode || '');
    setBankAccountName(profile.bankAccountName || '');
    setBankAccountNumber(profile.bankAccountNumber || '');
    setProfileImage(profile.profileImage || profile.user?.profilePictureUrl || '');
    setBannerImage(profile.bannerImage || '');
  }, [profile]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch<FreelancerMyProfileDTO>('/api/freelancers/me', {
        method: 'PUT',
        body: JSON.stringify({
          user: { fullName: fullName.trim() },
          title: title.trim(),
          hourlyRate: hourlyRate ? parseFloat(hourlyRate) : undefined,
          bio,
          skills: skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          languages: languages.trim(),
          workStyle: workStyle.trim(),
          bankName: bankName.trim(),
          bankBranchCode: bankBranchCode.trim(),
          bankAccountName: bankAccountName.trim(),
          bankAccountNumber: bankAccountNumber.trim(),
          profileImage: profileImage || undefined,
          bannerImage,
        }),
      }),
    onSuccess: async () => {
      toast('Profile & bank details saved!', 'success');
      await queryClient.invalidateQueries({ queryKey: ['freelancer', 'me'] });
      await syncWithBackend();
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to save profile.', 'error');
    },
  });

  const handleUpload = async (file: File, target: 'avatar' | 'banner') => {
    try {
      if (target === 'avatar') setUploadingAvatar(true);
      else setUploadingBanner(true);
      const url = await apiUploadFile(file);
      if (target === 'avatar') setProfileImage(url);
      else setBannerImage(url);
      toast(`${target === 'avatar' ? 'Photo' : 'Banner'} uploaded. Save changes to apply.`, 'success');
    } catch (err) {
      await alert(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      if (target === 'avatar') setUploadingAvatar(false);
      else setUploadingBanner(false);
    }
  };

  const handleRemoveAvatar = async () => {
    const ok = await confirm('Remove your profile picture?', 'warning');
    if (!ok) return;
    try {
      await apiFetch('/api/freelancers/me/photo', { method: 'DELETE' });
      setProfileImage('');
      toast('Profile picture removed.', 'info');
      await queryClient.invalidateQueries({ queryKey: ['freelancer', 'me'] });
    } catch (err) {
      await alert(err instanceof Error ? err.message : 'Failed to remove photo.', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    const ok = await confirm(
      'Once you delete your account, your profile, proposals, and files will be permanently removed. Continue?',
      'warning',
    );
    if (!ok) return;
    const typed = await prompt('Type DELETE in all caps to confirm:', '', 'warning');
    if (typed !== 'DELETE') {
      toast('Account deletion cancelled.', 'info');
      return;
    }
    try {
      await apiFetch('/api/users/account', { method: 'DELETE' });
      await alert('Your account has been permanently deleted.', 'info');
      await signOut();
    } catch (err) {
      await alert(err instanceof Error ? err.message : 'Failed to delete account.', 'error');
    }
  };

  const displayName = fullName || backendUser?.fullName || 'Freelancer';
  const kycStatus = normalizeKycStatus(profile?.kycStatus);

  return (
    <DashboardLayout
      role="FREELANCER"
      title="Freelancer Settings"
      subtitle="Update your portfolio bio, skills, payout bank details, and identity verification"
      actions={
        <Link
          to="/freelancer/verify-identity"
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-on-brand text-xs font-bold ${
            kycStatus === 'APPROVED'
              ? 'bg-success-600 hover:bg-success-solid-hover'
              : kycStatus === 'PENDING'
                ? 'bg-warning-600 hover:bg-warning-solid-hover'
                : kycStatus === 'REJECTED'
                  ? 'bg-danger-600 hover:bg-danger-solid-hover'
                  : 'bg-brand-ink hover:bg-brand-ink-hover'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          {kycStatus === 'APPROVED'
            ? 'Identity Verified'
            : kycStatus === 'PENDING'
              ? 'KYC Under Review'
              : kycStatus === 'REJECTED'
                ? 'Resubmit KYC'
                : 'Verify Identity (KYC)'}
        </Link>
      }
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading settings...
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-6 max-w-4xl"
        >
          <KycStatusBanner
            status={profile?.kycStatus}
            rejectionReason={profile?.kycRejectionReason}
            dismissed={profile?.kycBannerDismissed}
          />

          {/* Banner & Avatar */}
          <div className="glass-panel overflow-hidden">
            <div className="relative h-44 bg-gradient-to-r from-info-100 via-brand-strong/20 to-warning-100">
              {bannerImage && safeExternalUrl(bannerImage) && (
                <img src={safeExternalUrl(bannerImage)} alt="Cover Banner" className="w-full h-full object-cover" />
              )}
              <div className="absolute bottom-3 right-3 z-10 flex flex-col items-end gap-1.5">
                <div className="flex gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface/90 text-xs font-bold text-fg shadow hover:bg-surface">
                    {uploadingBanner ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                    Upload Banner
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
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
                <span className="px-2.5 py-0.5 rounded-lg bg-surface/85 backdrop-blur-sm text-[11px] font-medium text-fg/80 shadow-sm">
                  Recommended: 1500 × 300 px (5:1)
                </span>
              </div>
            </div>

            <div className="p-6 flex flex-wrap items-center justify-between gap-4 -mt-12 relative">
              <div className="flex items-center gap-5">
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
                        e.target.value = '';
                        if (f) handleUpload(f, 'avatar');
                      }}
                    />
                  </label>
                </div>
                <div className="pt-8">
                  <h2 className="text-lg font-extrabold text-fg-strong">{displayName}</h2>
                  <p className="text-xs text-fg/65">{backendUser?.email}</p>
                </div>
              </div>

              {profileImage && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="text-xs font-bold text-danger-600 hover:underline mt-6 cursor-pointer"
                >
                  Remove Photo
                </button>
              )}
            </div>
          </div>

          {/* Profile Info */}
          <div className="glass-panel p-6 sm:p-8 space-y-5">
            <h3 className="text-base font-extrabold text-fg-strong border-b border-line-warm/10 pb-3">
              Professional Profile
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Professional Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Full-Stack React & Spring Boot Developer"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Hourly Rate (LKR)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  placeholder="e.g., 3500"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Skills (comma separated)</label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="React, TypeScript, Spring Boot, UI/UX"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Languages</label>
                <input
                  type="text"
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  placeholder="English (Fluent), Sinhala (Native)"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Work Style</label>
                <input
                  type="text"
                  value={workStyle}
                  onChange={(e) => setWorkStyle(e.target.value)}
                  placeholder="Solo & Agile Team"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-fg-strong mb-1.5">Bio / Summary</label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Highlight your expertise, achievements, and how you work with clients..."
                className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
              />
            </div>
          </div>

          {/* Bank Details */}
          <div className="glass-panel p-6 sm:p-8 space-y-5">
            <div>
              <h3 className="text-base font-extrabold text-fg-strong flex items-center gap-2">
                <Building2 className="w-4 h-4 text-brand-strong" /> Payout Bank Account Details
              </h3>
              <p className="text-xs text-fg/65 mt-1">
                Used only by NutzyCraft admins when processing your manual bank transfer payouts.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Bank Name</label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g., Commercial Bank of Ceylon"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Branch Code / SWIFT</label>
                <input
                  type="text"
                  value={bankBranchCode}
                  onChange={(e) => setBankBranchCode(e.target.value)}
                  placeholder="e.g., 001 / CCEYLKLX"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Account Holder Name</label>
                <input
                  type="text"
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value)}
                  placeholder="Full legal name on bank account"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-fg-strong mb-1.5">Account Number</label>
                <input
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder="Bank account number"
                  className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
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
                  Permanently remove your freelancer profile, proposals, and files.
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
