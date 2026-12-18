import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, ShieldCheck, UploadCloud } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useNotify } from '@/context/NotifyContext';
import { apiUploadPrivateFile } from '@/lib/api';

export function VerifyIdentityPage() {
  const navigate = useNavigate();
  const { alert } = useNotify();

  const [docType, setDocType] = useState('National ID Card');
  const [docNumber, setDocNumber] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      await alert('Please upload a document image before submitting.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      await apiUploadPrivateFile(file, 'kyc');
      await alert(
        'Document uploaded and submitted for review! Verification usually takes 24 hours.',
        'success',
      );
      navigate('/freelancer/settings');
    } catch (err) {
      await alert(
        `Failed to submit document: ${err instanceof Error ? err.message : 'Upload failed'}`,
        'error',
      );
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      role="FREELANCER"
      title="Identity Verification (KYC)"
      subtitle="Verify your government-issued ID to unlock higher payout trust levels"
      actions={
        <Link
          to="/freelancer/settings"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-brown/20 bg-white/80 text-xs font-bold text-brown-dark hover:bg-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Settings
        </Link>
      }
    >
      <div className="glass-panel p-6 sm:p-8 max-w-xl">
        <div className="text-center mb-6 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
            <ShieldCheck className="w-4 h-4" /> Bank-Grade AES-256 Encryption
          </div>
          <h2 className="text-xl font-extrabold text-brown-dark">Verify Your Identity</h2>
          <p className="text-sm text-brown/70">
            To ensure a safe community, we require freelancers to verify their government ID.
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
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              placeholder="e.g., 199912345678"
              className="w-full px-4 py-2.5 rounded-xl border border-brown/20 bg-white/85 text-sm text-brown-dark focus:outline-none focus:border-caramel"
            />
          </div>

          <label className="cursor-pointer flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed border-brown/25 bg-white/60 hover:border-caramel transition-colors text-center">
            <UploadCloud className="w-9 h-9 text-caramel mb-2" />
            <span className="font-extrabold text-sm text-brown-dark">Upload Document Image</span>
            <span className="text-xs text-brown/60 mt-0.5">Click to browse (JPG, PNG, WEBP)</span>
            {file && <span className="mt-2 text-xs font-extrabold text-emerald-700">Selected: {file.name}</span>}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) setFile(e.target.files[0]);
              }}
            />
          </label>

          <div className="flex gap-3 pt-2">
            <Link
              to="/freelancer/settings"
              className="flex-1 text-center py-2.5 rounded-xl border border-brown/20 bg-white/80 text-sm font-bold text-brown-dark hover:bg-white"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 rounded-xl bg-brown text-white text-sm font-bold hover:bg-brown-dark disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Uploading...' : 'Submit for Review'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
