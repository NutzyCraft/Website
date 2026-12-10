import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Info, Loader2, Send, Wallet } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch, formatCurrencyLkr } from '@/lib/api';
import type { Transaction } from '@/types/api';

export function EarningsPage() {
  const queryClient = useQueryClient();
  const { alert, toast } = useNotify();

  const { data: transactions = [], isLoading } = useQuery<Transaction[]>({
    queryKey: ['transactions', 'mine'],
    queryFn: () => apiFetch<Transaction[]>('/api/transactions'),
  });

  const payoutMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/api/transactions/${id}/request-payout`, { method: 'POST' }),
    onSuccess: async () => {
      toast('Payout request submitted! Our finance team will arrange your bank transfer.', 'success');
      await queryClient.invalidateQueries({ queryKey: ['transactions', 'mine'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to request payout.', 'error');
    },
  });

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
      subtitle="Your subcontractor payout queue and transaction history"
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-brown/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-caramel" /> Loading earnings...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-lime-100 text-lime-700 flex items-center justify-center shrink-0">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase">Total Settled</p>
                <p className="text-xl font-extrabold text-brown-dark">{formatCurrencyLkr(totalSettled)}</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase">Available for Payout</p>
                <p className="text-xl font-extrabold text-brown-dark">{formatCurrencyLkr(available)}</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-fuchsia-100 text-fuchsia-700 flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase">Processing Transfer</p>
                <p className="text-xl font-extrabold text-brown-dark">{formatCurrencyLkr(processingTotal)}</p>
              </div>
            </div>
          </div>

          {/* Info Banner */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-50/90 to-amber-50/90 border border-brown/10 flex items-start gap-3">
            <Info className="w-5 h-5 text-brown-dark shrink-0 mt-0.5" />
            <div className="text-sm text-brown/80 leading-relaxed">
              <strong className="text-brown-dark">How Payouts Work:</strong> NutzyCraft pays you via{' '}
              <strong>manual bank transfer</strong> once a milestone is approved by the client. Click{' '}
              <strong>&ldquo;Request Payout&rdquo;</strong> on any available item below, and ensure your{' '}
              <Link to="/freelancer/settings" className="text-caramel font-bold hover:underline">
                bank details are saved
              </Link>{' '}
              in Settings.
            </div>
          </div>

          {/* Payout Queue */}
          <div className="glass-panel p-6 space-y-4">
            <h3 className="text-base font-extrabold text-brown-dark">Your Payout Queue</h3>
            {payoutItems.length === 0 ? (
              <div className="py-8 text-center text-brown/60 text-sm">
                No pending or available payouts right now. Complete a milestone to queue earnings here.
              </div>
            ) : (
              <div className="space-y-3">
                {payoutItems.map((item) => {
                  const isAvailable = item.status === 'PENDING';
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-white/85 border border-brown/10 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-3 h-3 rounded-full shrink-0 ${
                            isAvailable ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        />
                        <div>
                          <h4 className="font-extrabold text-sm text-brown-dark">{item.description}</h4>
                          <p className="text-xs text-brown/60">
                            {item.date ? new Date(item.date).toLocaleDateString() : '—'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="text-base font-extrabold text-brown-dark">
                          {formatCurrencyLkr(item.amount)}
                        </span>
                        {isAvailable ? (
                          <button
                            type="button"
                            disabled={payoutMutation.isPending}
                            onClick={() => payoutMutation.mutate(item.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark cursor-pointer disabled:opacity-60"
                          >
                            <Send className="w-3.5 h-3.5" /> Request Payout
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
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
            <div className="px-6 py-4 border-b border-brown/10">
              <h3 className="text-base font-extrabold text-brown-dark">Transaction History</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream/60 text-xs font-extrabold text-brown/70 uppercase">
                  <tr>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Type</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brown/10">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-brown/60">
                        No transactions found.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((t) => {
                      const isInbound = t.type === 'INBOUND_PAYHERE';
                      return (
                        <tr key={t.id} className="hover:bg-white/60">
                          <td className="px-6 py-3.5 text-xs text-brown/70 whitespace-nowrap">
                            {t.date ? new Date(t.date).toLocaleDateString() : '—'}
                          </td>
                          <td className="px-6 py-3.5 font-bold text-brown-dark">{t.description}</td>
                          <td className="px-6 py-3.5 text-xs text-brown/70">
                            {isInbound ? 'Payment Received' : 'Payout'}
                          </td>
                          <td
                            className={`px-6 py-3.5 font-extrabold whitespace-nowrap ${
                              isInbound ? 'text-emerald-600' : 'text-brown-dark'
                            }`}
                          >
                            {isInbound ? '+' : ''}
                            {formatCurrencyLkr(t.amount)}
                          </td>
                          <td className="px-6 py-3.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                                t.status === 'SETTLED' || t.status === 'RECEIVED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {t.status}
                            </span>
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
    </DashboardLayout>
  );
}
