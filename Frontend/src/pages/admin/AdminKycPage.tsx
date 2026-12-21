import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch } from '@/lib/api';
import type { AdminKycDTO } from '@/types/api';

type FilterTab = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'ALL', label: 'All' },
];

function statusBadge(status: string) {
  const s = (status || '').toUpperCase();
  if (s === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-100 text-success-800 text-[11px] font-extrabold">
        <ShieldCheck className="w-3.5 h-3.5" /> Approved
      </span>
    );
  }
  if (s === 'REJECTED') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-danger-100 text-danger-700 text-[11px] font-extrabold">
        <ShieldAlert className="w-3.5 h-3.5" /> Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning-100 text-warning-800 text-[11px] font-extrabold">
      <Clock className="w-3.5 h-3.5" /> Pending Review
    </span>
  );
}

function isPdfUrl(url?: string | null): boolean {
  if (!url) return false;
  return url.split('?')[0].toLowerCase().endsWith('.pdf');
}

export function AdminKycPage() {
  const queryClient = useQueryClient();
  const { alert, confirm, prompt, toast } = useNotify();

  const [activeTab, setActiveTab] = useState<FilterTab>('PENDING');
  const [previewItem, setPreviewItem] = useState<AdminKycDTO | null>(null);

  const { data: allSubmissions = [], isLoading, error } = useQuery<AdminKycDTO[]>({
    queryKey: ['admin', 'kyc'],
    queryFn: () => apiFetch<AdminKycDTO[]>('/api/admin/kyc'),
  });

  useEffect(() => {
    if (!previewItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewItem(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [previewItem]);

  const approveMutation = useMutation({
    mutationFn: (freelancerId: number) =>
      apiFetch<AdminKycDTO>(`/api/admin/kyc/${freelancerId}/approve`, { method: 'PUT' }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'kyc'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      if (previewItem?.freelancerId === updated.freelancerId) {
        setPreviewItem(updated);
      }
      toast(`${updated.freelancerName} is now verified and public.`, 'success');
    },
    onError: (err) => {
      alert(err instanceof Error ? err.message : 'Failed to approve KYC.', 'error');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ freelancerId, reason }: { freelancerId: number; reason: string }) =>
      apiFetch<AdminKycDTO>(`/api/admin/kyc/${freelancerId}/reject`, {
        method: 'PUT',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'kyc'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      if (previewItem?.freelancerId === updated.freelancerId) {
        setPreviewItem(updated);
      }
      toast(`Marked ${updated.freelancerName}'s KYC as rejected.`, 'info');
    },
    onError: (err) => {
      alert(err instanceof Error ? err.message : 'Failed to reject KYC.', 'error');
    },
  });

  const handleApprove = async (item: AdminKycDTO) => {
    const ok = await confirm(
      `Approve identity verification for ${item.freelancerName}? Their profile will go public and they will be able to apply for jobs.`,
      'warning',
    );
    if (!ok) return;
    approveMutation.mutate(item.freelancerId);
  };

  const handleReject = async (item: AdminKycDTO) => {
    const reason = await prompt(
      `Optional reason for rejecting ${item.freelancerName}'s KYC submission:`,
      item.rejectionReason || '',
      'warning',
    );
    if (reason === null) return;
    rejectMutation.mutate({ freelancerId: item.freelancerId, reason });
  };

  const counts: Record<FilterTab, number> = {
    PENDING: allSubmissions.filter((i) => i.kycStatus === 'PENDING').length,
    APPROVED: allSubmissions.filter((i) => i.kycStatus === 'APPROVED').length,
    REJECTED: allSubmissions.filter((i) => i.kycStatus === 'REJECTED').length,
    ALL: allSubmissions.length,
  };

  const filtered =
    activeTab === 'ALL'
      ? allSubmissions
      : allSubmissions.filter((item) => item.kycStatus === activeTab);

  return (
    <DashboardLayout
      role="ADMIN"
      title="KYC Identity Verification"
      subtitle="Review freelancer ID documents before making their profiles public and unlocking job applications"
    >
      <div className="space-y-6">
        {/* Filter tabs */}
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? 'bg-admin text-on-brand shadow-xs'
                    : 'bg-surface/80 text-fg-strong border border-line-warm/15 hover:bg-surface'
                }`}
              >
                {tab.label}
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    active ? 'bg-surface/20 text-on-brand' : 'bg-canvas text-fg/75'
                  }`}
                >
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading KYC submissions...
          </div>
        ) : error ? (
          <div className="glass-panel p-8 text-center text-danger-600 font-semibold">
            Failed to load KYC submissions.
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-panel p-12 text-center space-y-2 text-fg/65">
            <ShieldCheck className="w-10 h-10 text-brand-strong mx-auto opacity-70" />
            <p className="font-bold text-sm">
              {activeTab === 'PENDING'
                ? 'No pending KYC verifications right now.'
                : 'No submissions match this filter.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => (
              <div key={item.freelancerId} className="glass-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-extrabold text-fg-strong">{item.freelancerName}</h3>
                      {statusBadge(item.kycStatus)}
                    </div>
                    <p className="text-xs text-fg/65">
                      {item.freelancerEmail || 'No email'}
                      {item.title ? ` • ${item.title}` : ''}
                    </p>
                  </div>

                  {item.userId && (
                    <Link
                      to={`/admin/view-profile?userId=${item.userId}&role=FREELANCER`}
                      className="text-xs font-bold text-brand-strong hover:underline"
                    >
                      Inspect Profile &rarr;
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-canvas/70 border border-line-warm/10 rounded-xl p-3.5">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-fg/50">Document Type</span>
                    <span className="font-bold text-fg-strong">{item.documentType || '—'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-fg/50">Document Number</span>
                    <span className="font-bold text-fg-strong break-all">{item.documentNumber || '—'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-fg/50">Submitted</span>
                    <span className="font-bold text-fg-strong">
                      {item.submittedAt ? new Date(item.submittedAt).toLocaleString() : '—'}
                    </span>
                  </div>
                </div>

                {item.kycStatus === 'REJECTED' && item.rejectionReason && (
                  <div className="text-xs text-danger-700 bg-danger-50 border border-danger-200 rounded-xl px-3.5 py-2.5">
                    <strong>Rejection Reason:</strong> {item.rejectionReason}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={!item.documentUrl}
                    onClick={() => setPreviewItem(item)}
                    className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-line-warm/20 bg-surface text-xs font-bold text-fg-strong hover:bg-canvas disabled:opacity-50"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Document
                  </button>

                  {item.kycStatus !== 'REJECTED' && (
                    <button
                      type="button"
                      disabled={rejectMutation.isPending || approveMutation.isPending}
                      onClick={() => handleReject(item)}
                      className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-danger-50 border border-danger-200 text-xs font-bold text-danger-700 hover:bg-danger-100 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  )}

                  {item.kycStatus !== 'APPROVED' && (
                    <button
                      type="button"
                      disabled={approveMutation.isPending || rejectMutation.isPending}
                      onClick={() => handleApprove(item)}
                      className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Document Preview Modal */}
      {previewItem &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-ink-hover/50 backdrop-blur-xs p-4"
            onClick={() => setPreviewItem(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-surface border border-line-glass/90 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-line-warm/10">
                <div>
                  <h3 className="text-base font-extrabold text-fg-strong flex items-center gap-2">
                    {previewItem.freelancerName} {statusBadge(previewItem.kycStatus)}
                  </h3>
                  <p className="text-xs text-fg/65">
                    {previewItem.documentType} &bull; #{previewItem.documentNumber}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {previewItem.documentUrl && (
                    <a
                      href={previewItem.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-canvas text-xs font-bold text-fg-strong hover:bg-brand-ink/10"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Open
                    </a>
                  )}
                  <button
                    type="button"
                    aria-label="Close document preview"
                    onClick={() => setPreviewItem(null)}
                    className="cursor-pointer w-8 h-8 rounded-full bg-canvas text-fg-strong flex items-center justify-center hover:bg-brand-ink/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-6 bg-canvas/40 flex items-center justify-center min-h-[260px]">
                {!previewItem.documentUrl ? (
                  <p className="text-sm text-fg/65">Document preview URL is unavailable.</p>
                ) : isPdfUrl(previewItem.documentUrl) ? (
                  <div className="text-center space-y-3 py-6">
                    <FileText className="w-12 h-12 text-brand-strong mx-auto" />
                    <p className="text-sm font-bold text-fg-strong">PDF Document</p>
                    <a
                      href={previewItem.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-ink text-on-brand text-xs font-bold hover:bg-brand-ink-hover"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Open PDF in New Tab
                    </a>
                  </div>
                ) : (
                  <img
                    src={previewItem.documentUrl}
                    alt={`${previewItem.freelancerName} KYC document`}
                    className="max-h-[65vh] w-auto rounded-xl object-contain shadow-sm"
                  />
                )}
              </div>

              <div className="px-6 py-4 border-t border-line-warm/10 flex flex-wrap items-center justify-end gap-2.5">
                {previewItem.kycStatus !== 'REJECTED' && (
                  <button
                    type="button"
                    disabled={rejectMutation.isPending || approveMutation.isPending}
                    onClick={() => handleReject(previewItem)}
                    className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-danger-50 border border-danger-200 text-xs font-bold text-danger-700 hover:bg-danger-100 disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                )}
                {previewItem.kycStatus !== 'APPROVED' && (
                  <button
                    type="button"
                    disabled={approveMutation.isPending || rejectMutation.isPending}
                    onClick={() => handleApprove(previewItem)}
                    className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </DashboardLayout>
  );
}
