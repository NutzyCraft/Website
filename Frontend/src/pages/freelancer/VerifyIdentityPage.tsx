import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { normalizeKycStatus } from '@/components/freelancer/KycStatusBanner';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch, apiUploadPrivateFile } from '@/lib/api';
import type { FreelancerMyProfileDTO } from '@/types/api';

export function VerifyIdentityPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { alert } = useNotify();

  const { data: profile, isLoading } = useQuery<FreelancerMyProfileDTO>({
    queryKey: ['freelancer', 'me'],
    queryFn: () => apiFetch<FreelancerMyProfileDTO>('/api/freelancers/me'),
  });

  const [docType, setDocType] = useState('National ID Card');
  const [docNumber, setDocNumber] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showReplaceForm, setShowReplaceForm] = useState(false);

  const kycStatus = normalizeKycStatus(profile?.kycStatus);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docNumber.trim()) {
      await alert('Please enter your document number.', 'warning');
      return;
    }
    if (!file) {
      await alert('Please upload a document image before submitting.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const documentKey = await apiUploadPrivateFile(file, 'kyc');
      await apiFetch('/api/freelancers/me/kyc', {
        method: 'POST',
        body: JSON.stringify({
          documentType: docType,
          documentNumber: docNumber.trim(),
          documentKey,
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['freelancer', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['freelancer', 'dashboard'] }),
      ]);
      await alert(
        'Your identity verification has been submitted for admin review! Once approved, your profile will go public and you can apply for jobs.',
        'success',
      );
      setShowReplaceForm(false);
      setFile(null);
      navigate('/freelancer/dashboard');
    } catch (err) {
      await alert(
        `Failed to submit verification: ${err instanceof Error ? err.message : 'Upload failed'}`,
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      role="FREELANCER"
      title="Identity Verification (KYC)"
      subtitle="Verify your government-issued ID so your profile can go public and unlock job applications"
      actions={
        <Link
          to="/freelancer/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-brown/20 bg-white/80 text-xs font-bold text-brown-dark hover:bg-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
        </Link>
      }
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-brown/70 font-semibold max-w-xl">
          <Loader2 className="w-5 h-5 animate-spin text-caramel" /> Loading verification status...
        </div>
      ) : kycStatus === 'APPROVED' ? (
        <div className="glass-panel p-6 sm:p-8 max-w-xl text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-emerald-900">Your Identity Is Verified</h2>
            <p className="text-sm text-brown/75">
              An admin has approved your identity verification. Your profile is now public on NutzyCraft and you have full access to apply for jobs and submit proposals.
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 p-4 text-left text-xs text-emerald-900 space-y-1">
            <div>
              <strong>Document Type:</strong> {profile?.kycDocumentType || 'Government ID'}
            </div>
            {profile?.kycReviewedAt && (
              <div>
                <strong>Approved On:</strong> {new Date(profile.kycReviewedAt).toLocaleString()}
              </div>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link
              to="/freelancer/find-jobs"
              className="px-5 py-2.5 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark"
            >
              Browse Open Jobs
            </Link>
            <Link
              to="/freelancer/my-profile"
              className="px-5 py-2.5 rounded-xl border border-brown/20 bg-white text-xs font-bold text-brown-dark hover:bg-cream"
            >
              View My Profile
            </Link>
          </div>
        </div>
      ) : kycStatus === 'PENDING' && !showReplaceForm ? (
        <div className="glass-panel p-6 sm:p-8 max-w-xl text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Clock className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-brown-dark">Verification Under Admin Review</h2>
            <p className="text-sm text-brown/75">
              Thank you for submitting your ID. Our admin team is reviewing your details. Your profile stays hidden and job applications remain locked until approval.
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-4 text-left text-xs text-amber-950 space-y-1">
            <div>
              <strong>Document Type:</strong> {profile?.kycDocumentType || '—'}
            </div>
            <div>
              <strong>Document Number:</strong> {profile?.kycDocumentNumber || '—'}
            </div>
            {profile?.kycSubmittedAt && (
              <div>
                <strong>Submitted On:</strong> {new Date(profile.kycSubmittedAt).toLocaleString()}
              </div>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setDocType(profile?.kycDocumentType || 'National ID Card');
                setDocNumber(profile?.kycDocumentNumber || '');
                setShowReplaceForm(true);
              }}
              className="cursor-pointer px-4 py-2.5 rounded-xl border border-brown/20 bg-white text-xs font-bold text-brown-dark hover:bg-cream"
            >
              Replace Submitted Document
            </button>
            <Link
              to="/freelancer/dashboard"
              className="px-5 py-2.5 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      ) : (
        <div className="glass-panel p-6 sm:p-8 max-w-xl space-y-5">
          {kycStatus === 'REJECTED' && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-xs text-red-900">
              <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">Previous submission was not approved</p>
                <p className="mt-0.5">
                  {profile?.kycRejectionReason
                    ? `Reason: ${profile.kycRejectionReason}`
                    : 'Please upload a clearer photo of your valid government-issued ID and double-check the document number.'}
                </p>
              </div>
            </div>
          )}

          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
              <ShieldCheck className="w-4 h-4" /> Private &amp; Admin-Reviewed Only
            </div>
            <h2 className="text-xl font-extrabold text-brown-dark">Verify Your Identity</h2>
            <p className="text-sm text-brown/70">
              To keep NutzyCraft safe, your profile only goes public to clients—and job applications &amp; proposals unlock—after an admin approves your government ID.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-brown-dark mb-1.5">Select Document Type</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-brown/20 bg-white text-sm text-brown-dark focus:outline-none focus:border-caramel"
              >
                <option value="National ID Card">National ID Card</option>
                <option value="Passport">Passport</option>
                <option value="Driving License">Driving License</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-brown-dark mb-1.5">Document Number</label>
              <input
                type="text"
                required
                maxLength={100}
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                placeholder="e.g., 199912345678"
                className="w-full px-4 py-2.5 rounded-xl border border-brown/20 bg-white/85 text-sm text-brown-dark focus:outline-none focus:border-caramel"
              />
            </div>

            <label className="cursor-pointer flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed border-brown/25 bg-white/60 hover:border-caramel transition-colors text-center">
              <UploadCloud className="w-9 h-9 text-caramel mb-2" />
              <span className="font-extrabold text-sm text-brown-dark">Upload Document Image</span>
              <span className="text-xs text-brown/60 mt-0.5">Click to browse (JPG, PNG, WEBP, or PDF)</span>
              {file && <span className="mt-2 text-xs font-extrabold text-emerald-700">Selected: {file.name}</span>}
              <input
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) setFile(e.target.files[0]);
                }}
              />
            </label>

            <div className="flex gap-3 pt-2">
              {showReplaceForm ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowReplaceForm(false);
                    setFile(null);
                  }}
                  className="cursor-pointer flex-1 text-center py-2.5 rounded-xl border border-brown/20 bg-white/80 text-sm font-bold text-brown-dark hover:bg-white"
                >
                  Cancel
                </button>
              ) : (
                <Link
                  to="/freelancer/settings"
                  className="flex-1 text-center py-2.5 rounded-xl border border-brown/20 bg-white/80 text-sm font-bold text-brown-dark hover:bg-white"
                >
                  Cancel
                </Link>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-brown text-white text-sm font-bold hover:bg-brown-dark disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Submitting...' : 'Submit for Review'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
