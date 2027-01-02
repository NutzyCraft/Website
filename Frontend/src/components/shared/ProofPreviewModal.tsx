import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, ExternalLink, FileText, Loader2, RefreshCw, X } from 'lucide-react';
import { apiFetch, safeExternalUrl } from '@/lib/api';
import type { ProofUrlDTO } from '@/types/api';

interface ProofPreviewModalProps {
  transactionId: number | null;
  title?: string;
  onClose: () => void;
}

function isPdfUrl(url: string): boolean {
  const pathPart = url.split('?')[0].toLowerCase();
  return pathPart.endsWith('.pdf');
}

export function ProofPreviewModal({ transactionId, title, onClose }: ProofPreviewModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [expiresInMinutes, setExpiresInMinutes] = useState<number>(15);
  const [imgFailed, setImgFailed] = useState(false);

  const loadProofUrl = useCallback(async (txId: number) => {
    setLoading(true);
    setError(null);
    setImgFailed(false);
    try {
      const data = await apiFetch<ProofUrlDTO>(`/api/transactions/${txId}/proof`);
      const safe = safeExternalUrl(data.downloadUrl);
      if (!safe) {
        setError('Received an invalid download URL for this proof slip.');
        setDownloadUrl(null);
        return;
      }
      setDownloadUrl(safe);
      setExpiresInMinutes(data.expiresInMinutes || 15);
    } catch (err) {
      setDownloadUrl(null);
      setError(err instanceof Error ? err.message : 'Unable to load proof slip.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (transactionId == null) {
      setDownloadUrl(null);
      setError(null);
      return;
    }
    loadProofUrl(transactionId);
  }, [transactionId, loadProofUrl]);

  useEffect(() => {
    if (transactionId == null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [transactionId, onClose]);

  if (transactionId == null) return null;

  const isPdf = downloadUrl ? isPdfUrl(downloadUrl) : false;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Bank Transfer Slip Preview'}
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-line-warm/20 bg-surface shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-line-warm/15">
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-fg-strong truncate">
              {title || `Transfer Slip — Transaction #${transactionId}`}
            </h3>
            {downloadUrl && !loading && (
              <p className="text-xs text-fg/60">
                Secure link valid for {expiresInMinutes} minutes
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => loadProofUrl(transactionId)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-line-warm/20 bg-surface/80 text-xs font-bold text-fg-strong hover:bg-canvas disabled:opacity-50 cursor-pointer"
              title="Generate a fresh download link"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            {downloadUrl && (
              <a
                href={downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-ink text-on-brand text-xs font-bold hover:bg-brand-ink-hover"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open in New Tab
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-fg/70 hover:text-fg-strong hover:bg-canvas cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-auto flex-1 flex items-center justify-center bg-canvas/50 min-h-[300px]">
          {loading ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-fg/70">
              <Loader2 className="w-5 h-5 animate-spin text-brand-strong" />
              Loading secure proof slip...
            </div>
          ) : error ? (
            <div className="max-w-md text-center space-y-3 p-6 rounded-2xl border border-danger-200 bg-danger-50 text-danger-700">
              <AlertCircle className="w-8 h-8 mx-auto" />
              <p className="text-sm font-bold">{error}</p>
              <button
                type="button"
                onClick={() => loadProofUrl(transactionId)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-danger-600 text-on-brand text-xs font-bold hover:bg-danger-700 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Try Again
              </button>
            </div>
          ) : downloadUrl && isPdf ? (
            <div className="max-w-md w-full text-center space-y-4 p-8 rounded-2xl border border-line-warm/20 bg-surface">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-brand/15 text-brand-strong flex items-center justify-center">
                <FileText className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-extrabold text-fg-strong">PDF Bank Transfer Slip</h4>
                <p className="text-xs text-fg/65 mt-1">
                  For security, PDF receipts open directly in a new browser tab rather than being embedded inline.
                </p>
              </div>
              <a
                href={downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover"
              >
                <ExternalLink className="w-4 h-4" /> Open PDF in New Tab
              </a>
            </div>
          ) : downloadUrl && !imgFailed ? (
            <img
              src={downloadUrl}
              alt={title || 'Bank transfer proof slip'}
              onError={() => setImgFailed(true)}
              className="max-h-[68vh] max-w-full rounded-xl object-contain border border-line-warm/15 shadow-sm bg-surface"
            />
          ) : downloadUrl ? (
            <div className="max-w-md w-full text-center space-y-4 p-8 rounded-2xl border border-line-warm/20 bg-surface">
              <FileText className="w-10 h-10 mx-auto text-brand-strong" />
              <p className="text-sm font-bold text-fg-strong">Preview unavailable in this browser</p>
              <a
                href={downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover"
              >
                <ExternalLink className="w-4 h-4" /> Open Slip in New Tab
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
