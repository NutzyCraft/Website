import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, DollarSign, Download, Loader2, Percent, Wallet } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useNotify } from '@/context/NotifyContext';
import { apiDownloadBlob, apiFetch, formatCurrencyLkr } from '@/lib/api';
import type { AdminFinanceDTO, PendingPayoutDTO } from '@/types/api';

export function AdminFinancePage() {
  const queryClient = useQueryClient();
  const { alert, confirm, toast } = useNotify();

  const { data: finance, isLoading } = useQuery<AdminFinanceDTO>({
    queryKey: ['admin', 'finance'],
    queryFn: () => apiFetch<AdminFinanceDTO>('/api/admin/finance'),
  });

  const settleMutation = useMutation({
    mutationFn: (txId: number) =>
      apiFetch(`/api/admin/finance/payouts/${txId}/settle`, { method: 'PUT' }),
    onSuccess: async () => {
      toast('Payout marked as settled!', 'success');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'finance'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to settle payout.', 'error');
    },
  });

  const confirmInboundMutation = useMutation({
    mutationFn: (txId: number) =>
      apiFetch(`/api/admin/finance/inbound/${txId}/confirm`, { method: 'PUT' }),
    onSuccess: async () => {
      toast('Inbound bank transfer confirmed and payout queued!', 'success');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'finance'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to confirm bank transfer.', 'error');
    },
  });

  const handleConfirmInbound = async (tx: AdminFinanceDTO['recentTransactions'][number]) => {
    const ok = await confirm(
      `Confirm that you have received ${formatCurrencyLkr(tx.amount)} from ${tx.userName} (${tx.description})? This will queue the subcontractor payout.`,
      'warning',
    );
    if (ok) confirmInboundMutation.mutate(tx.id);
  };

  const handleSettle = async (payout: PendingPayoutDTO) => {
    const ok = await confirm(
      `Confirm that you have transferred ${formatCurrencyLkr(payout.amount)} to ${payout.freelancerName} (${payout.bankName} - ${payout.bankAccountNumber})?`,
      'warning',
    );
    if (ok) settleMutation.mutate(payout.transactionId);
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
      subtitle="Inbound bank transfers, agency commission, and subcontractor payout queue"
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
                <p className="text-[11px] text-success-700">Confirmed bank transfers</p>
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
                  Verify the client transfer in your banking portal, then click &ldquo;Confirm Received&rdquo; to queue the freelancer payout.
                </p>
              </div>
              {pendingInbound.length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-100 text-warning-800 text-xs font-extrabold">
                  <Clock className="w-3.5 h-3.5" /> {pendingInbound.length} Awaiting Confirmation
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-canvas/60 text-xs font-extrabold text-fg/70 uppercase">
                  <tr>
                    <th className="px-6 py-3">Client</th>
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-warm/10">
                  {pendingInbound.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-fg/60">
                        No inbound bank transfers awaiting confirmation.
                      </td>
                    </tr>
                  ) : (
                    pendingInbound.map((tx) => (
                      <tr key={tx.id} className="hover:bg-surface/60">
                        <td className="px-6 py-3.5 font-extrabold text-fg-strong">{tx.userName}</td>
                        <td className="px-6 py-3.5 text-xs text-fg/75">{tx.description}</td>
                        <td className="px-6 py-3.5 text-xs text-fg/70">
                          {tx.date ? new Date(tx.date).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-6 py-3.5 font-extrabold text-success-700 whitespace-nowrap">
                          {formatCurrencyLkr(tx.amount)}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={confirmInboundMutation.isPending}
                            onClick={() => handleConfirmInbound(tx)}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Received
                          </button>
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
                  Transfer funds via banking portal, then click &ldquo;Mark as Paid&rdquo;.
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
                    <th className="px-6 py-3">Milestone</th>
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
                    queue.map((p) => (
                      <tr key={p.transactionId} className="hover:bg-surface/60">
                        <td className="px-6 py-3.5">
                          <div className="font-extrabold text-fg-strong">{p.freelancerName}</div>
                          <div className="text-xs text-fg/60">{p.freelancerEmail}</div>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-fg/80">
                          <div className="font-bold">{p.bankName || 'Not provided'}</div>
                          <div>
                            {p.bankAccountNumber || '—'} ({p.bankBranchCode || '—'})
                          </div>
                          <div className="text-fg/55">{p.bankAccountName}</div>
                        </td>
                        <td className="px-6 py-3.5 font-extrabold text-success-700 whitespace-nowrap">
                          {formatCurrencyLkr(p.amount)}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-fg/75">{p.milestoneDescription}</td>
                        <td className="px-6 py-3.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-warning-100 text-warning-800 text-xs font-extrabold">
                            {p.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={settleMutation.isPending}
                            onClick={() => handleSettle(p)}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Mark as Paid
                          </button>
                        </td>
                      </tr>
                    ))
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
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-warm/10">
                  {txs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-fg/60">
                        No transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    txs.map((t) => (
                      <tr key={t.id} className="hover:bg-surface/60">
                        <td className="px-6 py-3.5 text-xs font-bold text-fg/65">#{t.id}</td>
                        <td className="px-6 py-3.5 font-bold text-fg-strong">{t.description}</td>
                        <td className="px-6 py-3.5 text-xs text-fg/70">
                          {t.date ? new Date(t.date).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-6 py-3.5 font-extrabold text-fg-strong">{formatCurrencyLkr(t.amount)}</td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                              t.status === 'SETTLED' || t.status === 'RECEIVED'
                                ? 'bg-success-100 text-success-800'
                                : 'bg-warning-100 text-warning-800'
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
