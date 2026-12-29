import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, Eye, Info, Loader2, Send, Wallet } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProofPreviewModal } from '@/components/shared/ProofPreviewModal';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch, formatCurrencyLkr } from '@/lib/api';
import type { FreelancerMyProfileDTO, Transaction } from '@/types/api';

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

export function EarningsPage() {
  const queryClient = useQueryClient();
  const { alert, toast } = useNotify();
  const [viewProof, setViewProof] = useState<{ id: number; title: string } | null>(null);

  const { data: transactions = [], isLoading } = useQuery<Transaction[]>({
    queryKey: ['transactions', 'mine'],
    queryFn: () => apiFetch<Transaction[]>('/api/transactions'),
  });

  const { data: profile } = useQuery<FreelancerMyProfileDTO>({
    queryKey: ['freelancer', 'me'],
    queryFn: () => apiFetch<FreelancerMyProfileDTO>('/api/freelancers/me'),
  });

  const payoutMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/api/transactions/${id}/request-payout`, { method: 'POST' }),
    onSuccess: async () => {
      toast('Payout request submitted! Our finance team has been notified.', 'success');
      await queryClient.invalidateQueries({ queryKey: ['transactions', 'mine'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to request payout.', 'error');
    },
  });

  const hasBankDetails = Boolean(
    profile?.bankName?.trim() &&
      profile?.bankAccountName?.trim() &&
      profile?.bankAccountNumber?.trim()
  );

  let totalSettled = 0;
  let available = 0;
  let processingTotal = 0;

  const payoutItems = transactions.filter((t) => {
    if (t.type !== 'OUTBOUND_MANUAL') return false;
    if (t.status === 'SETTLED') {
      totalSettled += t.amount || 0;
      return false;
    }
    if (t.status === 'PENDING') {
      available += t.amount || 0;
      return true;
    }
    if (t.status === 'PROCESSING') {
      processingTotal += t.amount || 0;
      return true;
    }
    return false;
  });

  return (
    <DashboardLayout
      role="FREELANCER"
      title="Earnings & Payouts"
      subtitle="Your subcontractor payout queue, bank transfer proofs, and transaction history"
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading earnings...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Missing Bank Details Warning */}
          {profile && !hasBankDetails && (
            <div className="p-4 rounded-2xl bg-warning-50 border border-warning-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-warning-700 shrink-0 mt-0.5" />
              <div className="text-sm text-warning-900">
                <strong className="font-extrabold">Bank details required to request payouts:</strong> Please add your{' '}
                <strong>bank name</strong>, <strong>account holder name</strong>, and{' '}
                <strong>account number</strong> in{' '}
                <Link to="/freelancer/settings" className="text-brand-strong font-bold underline">
                  Freelancer Settings
                </Link>{' '}
                before requesting a payout.
              </div>
            </div>
          )}

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-tag-lime-100 text-tag-lime-700 flex items-center justify-center shrink-0">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-fg/60 uppercase">Total Settled</p>
                <p className="text-xl font-extrabold text-fg-strong">{formatCurrencyLkr(totalSettled)}</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-success-100 text-success-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-fg/60 uppercase">Available for Payout</p>
                <p className="text-xl font-extrabold text-fg-strong">{formatCurrencyLkr(available)}</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-tag-fuchsia-100 text-tag-fuchsia-700 flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-fg/60 uppercase">Processing Transfer</p>
                <p className="text-xl font-extrabold text-fg-strong">{formatCurrencyLkr(processingTotal)}</p>
              </div>
            </div>
          </div>

          {/* Info Banner */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-tag-indigo-50/90 to-warning-50/90 border border-line-warm/10 flex items-start gap-3">
            <Info className="w-5 h-5 text-fg-strong shrink-0 mt-0.5" />
            <div className="text-sm text-fg/80 leading-relaxed">
              <strong className="text-fg-strong">How Payouts Work:</strong> Once an admin verifies the client&apos;s
              bank transfer, your payout appears below. Click <strong>&ldquo;Request Payout&rdquo;</strong> to notify
              our finance team. After transferring funds to your bank account, we upload the transfer slip so you can
              view it anytime in your Transaction History.
            </div>
          </div>

          {/* Payout Queue */}
          <div className="glass-panel p-6 space-y-4">
            <h3 className="text-base font-extrabold text-fg-strong">Your Payout Queue</h3>
            {payoutItems.length === 0 ? (
              <div className="py-8 text-center text-fg/60 text-sm">
                No pending or available payouts right now. Once client payment is confirmed, your earnings appear here.
              </div>
            ) : (
              <div className="space-y-3">
                {payoutItems.map((item) => {
                  const isAvailable = item.status === 'PENDING';
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-surface/85 border border-line-warm/10 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-3 h-3 rounded-full shrink-0 ${
                            isAvailable ? 'bg-success-500' : 'bg-info-500'
                          }`}
                        />
                        <div>
                          <h4 className="font-extrabold text-sm text-fg-strong">{item.description}</h4>
                          <p className="text-xs text-fg/60">
                            Queued: {item.date ? new Date(item.date).toLocaleDateString() : '—'}
                            {item.requestedAt
                              ? ` • Requested: ${new Date(item.requestedAt).toLocaleDateString()}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="text-base font-extrabold text-fg-strong">
                          {formatCurrencyLkr(item.amount)}
                        </span>
                        {isAvailable ? (
                          <button
                            type="button"
                            disabled={payoutMutation.isPending || !hasBankDetails}
                            title={
                              !hasBankDetails
                                ? 'Save your bank account details in Settings first'
                                : 'Request manual bank transfer payout'
                            }
                            onClick={() => payoutMutation.mutate(item.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-ink text-on-brand text-xs font-bold hover:bg-brand-ink-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Send className="w-3.5 h-3.5" /> Request Payout
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-info-100 text-info-800 text-xs font-extrabold">
                            <Clock className="w-3.5 h-3.5" /> Admin Processing
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Transaction History */}
          <div className="glass-panel overflow-hidden">
            <div className="px-6 py-4 border-b border-line-warm/10">
              <h3 className="text-base font-extrabold text-fg-strong">Transaction History</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-canvas/60 text-xs font-extrabold text-fg/70 uppercase">
                  <tr>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Ref #</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Transfer Slip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-warm/10">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-fg/60">
                        No transactions found.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((t) => {
                      const isInbound = t.type === 'INBOUND_BANK_TRANSFER';
                      return (
                        <tr key={t.id} className="hover:bg-surface/60">
                          <td className="px-6 py-3.5 text-xs text-fg/70 whitespace-nowrap">
                            {t.date ? new Date(t.date).toLocaleDateString() : '—'}
                          </td>
                          <td className="px-6 py-3.5">
                            <div className="font-bold text-fg-strong">{t.description}</div>
                            <div className="text-[11px] text-fg/55">
                              {isInbound ? 'Payment Received' : 'Subcontractor Payout'}
                              {t.settledAt ? ` • Settled ${new Date(t.settledAt).toLocaleDateString()}` : ''}
                            </div>
                          </td>
                          <td className="px-6 py-3.5 text-xs font-mono text-fg/75">
                            {t.referenceNumber || '—'}
                          </td>
                          <td
                            className={`px-6 py-3.5 font-extrabold whitespace-nowrap ${
                              isInbound ? 'text-success-600' : 'text-fg-strong'
                            }`}
                          >
                            {isInbound ? '+' : ''}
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
                            {t.hasProof ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setViewProof({ id: t.id, title: `Payout Transfer Slip — #${t.id}` })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-line-warm/20 bg-surface text-xs font-bold text-fg-strong hover:bg-canvas cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-brand-strong" /> View Slip
                              </button>
                            ) : (
                              <span className="text-xs text-fg/45">—</span>
                            )}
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

      <ProofPreviewModal
        transactionId={viewProof?.id ?? null}
        title={viewProof?.title}
        onClose={() => setViewProof(null)}
      />
    </DashboardLayout>
  );
}
