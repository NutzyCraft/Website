import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Eye,
  FileText,
  Loader2,
  Percent,
  Upload,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProofPreviewModal } from '@/components/shared/ProofPreviewModal';
import { useNotify } from '@/context/NotifyContext';
import { apiDownloadBlob, apiFetch, formatCurrencyLkr } from '@/lib/api';
import type { AdminFinanceDTO, AdminTransactionItemDTO, PendingPayoutDTO } from '@/types/api';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

function statusBadgeClass(status: string): string {
  switch ((status || '').toUpperCase()) {
    case 'SETTLED':
    case 'RECEIVED':
      return 'bg-success-100 text-success-800';
    case 'PROCESSING':
      return 'bg-info-100 text-info-800';
    case 'REJECTED':
      return 'bg-danger-100 text-danger-700';
    default:
      return 'bg-warning-100 text-warning-800';
  }
}

function validateSlipFile(file: File): string | null {
  const mime = file.type.toLowerCase();
  if (mime && !ALLOWED_MIME_TYPES.has(mime)) {
    return 'Unsupported file type. Allowed: JPEG, PNG, WEBP, or PDF.';
  }
  if (file.size === 0) return 'File must not be empty.';
  if (file.size > MAX_FILE_SIZE_BYTES) return 'File exceeds the 10MB limit.';
  return null;
}

interface SlipModalState {
  mode: 'settle' | 'replace';
  transactionId: number;
  title: string;
  subtitle?: string;
  bankSummary?: string;
  amount?: number;
}

export function AdminFinancePage() {
  const queryClient = useQueryClient();
  const { alert, confirm, toast } = useNotify();

  const [viewProof, setViewProof] = useState<{ id: number; title: string } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminTransactionItemDTO | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [slipModal, setSlipModal] = useState<SlipModalState | null>(null);
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipRef, setSlipRef] = useState('');
  const [slipError, setSlipError] = useState<string | null>(null);

  const { data: finance, isLoading } = useQuery<AdminFinanceDTO>({
    queryKey: ['admin', 'finance'],
    queryFn: () => apiFetch<AdminFinanceDTO>('/api/admin/finance'),
  });

  useEffect(() => {
    if (!rejectTarget && !slipModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRejectTarget(null);
        setSlipModal(null);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [rejectTarget, slipModal]);

  const confirmInboundMutation = useMutation({
    mutationFn: (txId: number) =>
      apiFetch(`/api/admin/finance/inbound/${txId}/confirm`, { method: 'PUT' }),
    onSuccess: async () => {
      toast('Inbound bank transfer approved and payout queued!', 'success');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'finance'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to confirm bank transfer.', 'error');
    },
  });

  const rejectInboundMutation = useMutation({
    mutationFn: ({ txId, reason }: { txId: number; reason: string }) =>
      apiFetch(`/api/admin/finance/inbound/${txId}/reject`, {
        method: 'PUT',
        body: JSON.stringify({ reason: reason.trim() || undefined }),
      }),
    onSuccess: async () => {
      setRejectTarget(null);
      setRejectReason('');
      toast('Inbound bank transfer rejected. Client has been notified.', 'info');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'finance'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to reject bank transfer.', 'error');
    },
  });

  const slipMutation = useMutation({
    mutationFn: ({
      mode,
      txId,
      file,
      referenceNumber,
    }: {
      mode: 'settle' | 'replace';
      txId: number;
      file: File;
      referenceNumber: string;
    }) => {
      const formData = new FormData();
      formData.append('proof', file);
      if (referenceNumber.trim()) {
        formData.append('referenceNumber', referenceNumber.trim());
      }
      if (mode === 'settle') {
        return apiFetch(`/api/admin/finance/payouts/${txId}/settle`, {
          method: 'PUT',
          body: formData,
        });
      }
      return apiFetch(`/api/admin/finance/payouts/${txId}/proof`, {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: async (_, vars) => {
      setSlipModal(null);
      setSlipFile(null);
      setSlipRef('');
      setSlipError(null);
      toast(
        vars.mode === 'settle'
          ? 'Payout settled and transfer slip uploaded!'
          : 'Payout transfer slip updated!',
        'success'
      );
      await queryClient.invalidateQueries({ queryKey: ['admin', 'finance'] });
    },
    onError: (err: unknown) => {
      setSlipError(err instanceof Error ? err.message : 'Failed to upload transfer slip.');
    },
  });

  const handleConfirmInbound = async (tx: AdminTransactionItemDTO) => {
    const ok = await confirm(
      `Approve ${formatCurrencyLkr(tx.amount)} from ${tx.userName} (${tx.description})? This will mark the milestone paid and queue the subcontractor payout.`,
      'warning'
    );
    if (ok) confirmInboundMutation.mutate(tx.id);
  };

  const openSettleModal = (payout: PendingPayoutDTO) => {
    setSlipFile(null);
    setSlipRef(payout.referenceNumber || '');
    setSlipError(null);
    setSlipModal({
      mode: 'settle',
      transactionId: payout.transactionId,
      title: `Settle Payout — ${payout.freelancerName}`,
      subtitle: payout.milestoneDescription,
      bankSummary: `${payout.bankName} • ${payout.bankAccountNumber} (${payout.bankBranchCode || '—'}) • ${payout.bankAccountName}`,
      amount: payout.amount,
    });
  };

  const openReplaceSlipModal = (tx: AdminTransactionItemDTO) => {
    setSlipFile(null);
    setSlipRef(tx.referenceNumber || '');
    setSlipError(null);
    setSlipModal({
      mode: 'replace',
      transactionId: tx.id,
      title: `Replace Transfer Slip — #${tx.id}`,
      subtitle: tx.description,
      amount: tx.amount,
    });
  };

  const handleSlipFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validateSlipFile(file);
    if (err) {
      setSlipError(err);
      return;
    }
    setSlipError(null);
    setSlipFile(file);
  };

  const handleExport = async () => {
    try {
      await apiDownloadBlob('/api/admin/finance/export', 'finance_report.csv');
      toast('Finance CSV downloaded.', 'success');
    } catch (err) {
      await alert(err instanceof Error ? err.message : 'Failed to export finance report.', 'error');
    }
  };

  const queue = finance?.pendingPayoutQueue || [];
  const pendingInbound = finance?.pendingInboundPayments || [];
  const txs = finance?.recentTransactions || [];

  return (
    <DashboardLayout
      role="ADMIN"
      title="Financial Overview"
      subtitle="Inbound bank transfers, proof review, agency commission, and subcontractor payout queue"
      actions={
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-line-warm/20 bg-surface/85 text-xs font-bold text-fg-strong hover:bg-surface cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export CSV Report
        </button>
      }
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading financial telemetry...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-success-100 text-success-700 flex items-center justify-center shrink-0">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-fg/60 uppercase">Total Revenue</p>
                <p className="text-xl font-extrabold text-fg-strong">{formatCurrencyLkr(finance?.totalRevenue)}</p>
                <p className="text-[11px] text-success-700">Approved bank transfers</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-warning-100 text-warning-700 flex items-center justify-center shrink-0">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-fg/60 uppercase">Pending Payouts</p>
                <p className="text-xl font-extrabold text-fg-strong">{formatCurrencyLkr(finance?.pendingPayouts)}</p>
                <p className="text-[11px] text-warning-700">Awaiting manual transfer</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-tag-orange-100 text-tag-orange-700 flex items-center justify-center shrink-0">
                <Percent className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-fg/60 uppercase">Net Margin</p>
                <p className="text-xl font-extrabold text-fg-strong">
                  {formatCurrencyLkr(finance?.commissionEarnings)}
                </p>
                <p className="text-[11px] text-fg/60">Agency commission</p>
              </div>
            </div>
          </div>

          {/* Pending Inbound Bank Transfers */}
          <div className="glass-panel overflow-hidden">
            <div className="px-6 py-4 border-b border-line-warm/10 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-fg-strong">Pending Inbound Bank Transfers</h3>
                <p className="text-xs text-fg/60">
                  Review each client&apos;s uploaded transfer slip and match it in your banking portal before approving.
                </p>
              </div>
              {pendingInbound.length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-100 text-warning-800 text-xs font-extrabold">
                  <Clock className="w-3.5 h-3.5" /> {pendingInbound.length} Awaiting Review
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-canvas/60 text-xs font-extrabold text-fg/70 uppercase">
                  <tr>
                    <th className="px-6 py-3">Client</th>
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Reference #</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Proof</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-warm/10">
                  {pendingInbound.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-fg/60">
                        No inbound bank transfers awaiting confirmation.
                      </td>
                    </tr>
                  ) : (
                    pendingInbound.map((tx) => (
                      <tr key={tx.id} className="hover:bg-surface/60">
                        <td className="px-6 py-3.5">
                          <div className="font-extrabold text-fg-strong">{tx.userName}</div>
                          <div className="text-[11px] text-fg/55">{tx.date || '—'}</div>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-fg/75">{tx.description}</td>
                        <td className="px-6 py-3.5 text-xs font-mono text-fg/75">
                          {tx.referenceNumber || '—'}
                        </td>
                        <td className="px-6 py-3.5 font-extrabold text-success-700 whitespace-nowrap">
                          {formatCurrencyLkr(tx.amount)}
                        </td>
                        <td className="px-6 py-3.5">
                          {tx.hasProof ? (
                            <button
                              type="button"
                              onClick={() =>
                                setViewProof({ id: tx.id, title: `Client Slip — ${tx.userName} (#${tx.id})` })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-line-warm/20 bg-surface text-xs font-bold text-fg-strong hover:bg-canvas cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-brand-strong" /> View Slip
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-danger-50 text-danger-700 text-[11px] font-bold">
                              <AlertCircle className="w-3 h-3" /> No proof yet
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={!tx.hasProof || confirmInboundMutation.isPending}
                              onClick={() => handleConfirmInbound(tx)}
                              title={!tx.hasProof ? 'Client must upload proof before approval' : 'Approve transfer'}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              disabled={rejectInboundMutation.isPending}
                              onClick={() => {
                                setRejectTarget(tx);
                                setRejectReason('');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-danger-200 bg-danger-50 text-danger-700 text-xs font-bold hover:bg-danger-100 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pending Payouts Queue */}
          <div className="glass-panel overflow-hidden">
            <div className="px-6 py-4 border-b border-line-warm/10 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-fg-strong">Pending Subcontractor Payouts</h3>
                <p className="text-xs text-fg/60">
                  Freelancer-requested (<strong>PROCESSING</strong>) items appear first. Transfer funds via banking
                  portal, then click &ldquo;Settle &amp; Upload Slip&rdquo;.
                </p>
              </div>
              {queue.length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-100 text-warning-800 text-xs font-extrabold">
                  <Clock className="w-3.5 h-3.5" /> {queue.length} Pending
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-canvas/60 text-xs font-extrabold text-fg/70 uppercase">
                  <tr>
                    <th className="px-6 py-3">Subcontractor</th>
                    <th className="px-6 py-3">Bank Details</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-warm/10">
                  {queue.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-fg/60">
                        No pending payouts queued.
                      </td>
                    </tr>
                  ) : (
                    queue.map((p) => {
                      const isRequested = p.status === 'PROCESSING';
                      return (
                        <tr
                          key={p.transactionId}
                          className={isRequested ? 'bg-info-50/40 hover:bg-info-50/70' : 'hover:bg-surface/60'}
                        >
                          <td className="px-6 py-3.5">
                            <div className="font-extrabold text-fg-strong">{p.freelancerName}</div>
                            <div className="text-xs text-fg/60">{p.freelancerEmail}</div>
                          </td>
                          <td className="px-6 py-3.5 text-xs text-fg/80">
                            <div className="font-bold">{p.bankName || 'Not provided'}</div>
                            <div className="font-mono">
                              {p.bankAccountNumber || '—'} ({p.bankBranchCode || '—'})
                            </div>
                            <div className="text-fg/55">{p.bankAccountName}</div>
                          </td>
                          <td className="px-6 py-3.5 font-extrabold text-success-700 whitespace-nowrap">
                            {formatCurrencyLkr(p.amount)}
                          </td>
                          <td className="px-6 py-3.5 text-xs text-fg/75">{p.milestoneDescription}</td>
                          <td className="px-6 py-3.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${statusBadgeClass(p.status)}`}
                            >
                              {isRequested ? 'REQUESTED' : p.status}
                            </span>
                            {p.requestedAt && (
                              <div className="text-[11px] text-fg/55 mt-1">
                                {new Date(p.requestedAt).toLocaleDateString()}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openSettleModal(p)}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" /> Settle &amp; Upload Slip
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* All Transactions */}
          <div className="glass-panel overflow-hidden">
            <div className="px-6 py-4 border-b border-line-warm/10">
              <h3 className="text-base font-extrabold text-fg-strong">All Transactions</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-canvas/60 text-xs font-extrabold text-fg/70 uppercase">
                  <tr>
                    <th className="px-6 py-3">ID</th>
                    <th className="px-6 py-3">Type</th>
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Ref #</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Proof</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-warm/10">
                  {txs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-fg/60">
                        No transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    txs.map((t) => {
                      const isInbound = t.type === 'INBOUND_BANK_TRANSFER';
                      const actor = t.settledByEmail || t.reviewedByEmail;
                      return (
                        <tr key={t.id} className="hover:bg-surface/60">
                          <td className="px-6 py-3.5 text-xs font-bold text-fg/65">#{t.id}</td>
                          <td className="px-6 py-3.5 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                isInbound ? 'bg-info-100 text-info-800' : 'bg-tag-indigo-100 text-tag-indigo-800'
                              }`}
                            >
                              {isInbound ? 'Inbound' : 'Payout'}
                            </span>
                          </td>
                          <td className="px-6 py-3.5">
                            <div className="font-bold text-fg-strong">{t.description}</div>
                            <div className="text-[11px] text-fg/55">
                              {t.userName} &bull; {t.date || '—'}
                              {actor ? ` • by ${actor}` : ''}
                            </div>
                            {t.status === 'REJECTED' && t.rejectionReason && (
                              <div className="text-[11px] text-danger-700 mt-0.5">
                                Reason: {t.rejectionReason}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-xs font-mono text-fg/75">
                            {t.referenceNumber || '—'}
                          </td>
                          <td className="px-6 py-3.5 font-extrabold text-fg-strong whitespace-nowrap">
                            {formatCurrencyLkr(t.amount)}
                          </td>
                          <td className="px-6 py-3.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${statusBadgeClass(t.status)}`}
                            >
                              {t.status}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {t.hasProof && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setViewProof({ id: t.id, title: `Transfer Slip — Transaction #${t.id}` })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-line-warm/20 bg-surface text-xs font-bold text-fg-strong hover:bg-canvas cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5 text-brand-strong" /> View
                                </button>
                              )}
                              {!isInbound && (
                                <button
                                  type="button"
                                  onClick={() => openReplaceSlipModal(t)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-line-warm/20 bg-canvas/70 text-xs font-bold text-fg/80 hover:bg-canvas cursor-pointer"
                                >
                                  <Upload className="w-3 h-3" /> {t.hasProof ? 'Replace' : 'Upload'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Reject Inbound Proof Modal */}
      {rejectTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
            onClick={() => setRejectTarget(null)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="w-full max-w-md rounded-2xl border border-line-warm/20 bg-surface shadow-2xl p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-fg-strong">Reject Bank Transfer Proof</h3>
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="p-1 rounded-lg text-fg/60 hover:bg-canvas cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-fg/75">
                Rejecting <strong>{formatCurrencyLkr(rejectTarget.amount)}</strong> from{' '}
                <strong>{rejectTarget.userName}</strong> ({rejectTarget.description}). The client will be notified
                and asked to resubmit proof.
              </p>
              <div>
                <label className="block text-xs font-bold text-fg-strong mb-1.5">
                  Reason for rejection <span className="text-fg/50 font-normal">(optional, shown to client)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g., Slip amount does not match milestone amount, or screenshot is unreadable."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 rounded-xl border border-line-warm/20 text-xs font-bold text-fg-strong hover:bg-canvas cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={rejectInboundMutation.isPending}
                  onClick={() => rejectInboundMutation.mutate({ txId: rejectTarget.id, reason: rejectReason })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-danger-600 text-on-brand text-xs font-bold hover:bg-danger-700 disabled:opacity-50 cursor-pointer"
                >
                  {rejectInboundMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Reject
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Settle Payout / Replace Slip Modal */}
      {slipModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
            onClick={() => setSlipModal(null)}
            role="dialog"
            aria-modal="true"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!slipFile) {
                  setSlipError('Please select a transfer slip file (JPEG, PNG, WEBP, or PDF).');
                  return;
                }
                slipMutation.mutate({
                  mode: slipModal.mode,
                  txId: slipModal.transactionId,
                  file: slipFile,
                  referenceNumber: slipRef,
                });
              }}
              className="w-full max-w-lg rounded-2xl border border-line-warm/20 bg-surface shadow-2xl p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-fg-strong">{slipModal.title}</h3>
                  {slipModal.subtitle && <p className="text-xs text-fg/65 mt-0.5">{slipModal.subtitle}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => setSlipModal(null)}
                  className="p-1 rounded-lg text-fg/60 hover:bg-canvas cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {(slipModal.amount != null || slipModal.bankSummary) && (
                <div className="rounded-xl bg-canvas/70 border border-line-warm/15 p-3.5 text-xs space-y-1">
                  {slipModal.amount != null && (
                    <div className="font-extrabold text-sm text-success-700">
                      Amount: {formatCurrencyLkr(slipModal.amount)}
                    </div>
                  )}
                  {slipModal.bankSummary && <div className="text-fg/80">{slipModal.bankSummary}</div>}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-fg-strong mb-1.5">
                  Bank Reference Number <span className="text-fg/50 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={slipRef}
                  onChange={(e) => setSlipRef(e.target.value)}
                  placeholder="e.g., OUT-20261229-98765"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-fg-strong mb-1.5">
                  Transfer Slip Proof <span className="text-danger-600">*</span> (JPEG, PNG, WEBP, PDF — max 10 MB)
                </label>
                <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line-warm/30 bg-surface/60 px-4 py-5 text-center hover:border-brand-strong cursor-pointer">
                  <Upload className="w-5 h-5 text-brand-strong" />
                  <span className="text-xs font-bold text-fg-strong">
                    {slipFile ? 'Change transfer slip file' : 'Select bank transfer slip'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleSlipFileChange}
                    className="sr-only"
                  />
                </label>
                {slipFile && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-line-warm/15 bg-canvas/60 px-3 py-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-fg-strong truncate">
                      <FileText className="w-4 h-4 text-brand-strong shrink-0" />
                      {slipFile.name} ({(slipFile.size / 1024).toFixed(1)} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSlipFile(null)}
                      className="text-fg/60 hover:text-danger-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {slipError && (
                <div className="p-3 rounded-xl bg-danger-50 border border-danger-200 text-danger-700 text-xs font-bold">
                  {slipError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSlipModal(null)}
                  className="px-4 py-2 rounded-xl border border-line-warm/20 text-xs font-bold text-fg-strong hover:bg-canvas cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!slipFile || slipMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover disabled:opacity-50 cursor-pointer"
                >
                  {slipMutation.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  {slipModal.mode === 'settle' ? 'Confirm Settled & Upload Slip' : 'Upload New Slip'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      <ProofPreviewModal
        transactionId={viewProof?.id ?? null}
        title={viewProof?.title}
        onClose={() => setViewProof(null)}
      />
    </DashboardLayout>
  );
}
