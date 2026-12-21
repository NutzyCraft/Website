import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, ShieldAlert } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch } from '@/lib/api';
import type { AdminDisputeDTO } from '@/types/api';

export function AdminDisputesPage() {
  const queryClient = useQueryClient();
  const { alert, confirm, toast } = useNotify();

  const { data: disputes = [], isLoading } = useQuery<AdminDisputeDTO[]>({
    queryKey: ['admin', 'disputes'],
    queryFn: () => apiFetch<AdminDisputeDTO[]>('/api/admin/disputes'),
  });

  const resolveMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/admin/disputes/${id}/resolve`, { method: 'PUT' }),
    onSuccess: async () => {
      toast('Dispute marked as resolved.', 'success');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'disputes'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to resolve dispute.', 'error');
    },
  });

  const handleResolve = async (d: AdminDisputeDTO) => {
    const ok = await confirm(`Mark dispute #${d.id} as RESOLVED?`, 'warning');
    if (ok) resolveMutation.mutate(d.id);
  };

  return (
    <DashboardLayout
      role="ADMIN"
      title="Disputes Resolution"
      subtitle="Review escalated client/freelancer contract issues and mark resolved"
    >
      <div className="glass-panel overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading disputes...
          </div>
        ) : disputes.length === 0 ? (
          <div className="p-12 text-center text-fg/65 space-y-2">
            <ShieldAlert className="w-10 h-10 text-success-500 mx-auto" />
            <p className="font-bold">No disputes on record.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-canvas/60 text-xs font-extrabold text-fg/70 uppercase">
                <tr>
                  <th className="px-6 py-3.5">ID</th>
                  <th className="px-6 py-3.5">Client</th>
                  <th className="px-6 py-3.5">Freelancer</th>
                  <th className="px-6 py-3.5">Issue Summary</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-warm/10">
                {disputes.map((d) => (
                  <tr key={d.id} className="hover:bg-surface/60">
                    <td className="px-6 py-3.5 text-xs font-bold text-fg/65">#{d.id}</td>
                    <td className="px-6 py-3.5 font-bold text-fg-strong">{d.clientName}</td>
                    <td className="px-6 py-3.5 font-bold text-fg-strong">{d.freelancerName}</td>
                    <td className="px-6 py-3.5 text-xs text-fg/80 max-w-md">{d.issue}</td>
                    <td className="px-6 py-3.5 text-xs text-fg/70">
                      {d.date ? new Date(d.date).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                          d.status === 'RESOLVED' ? 'bg-success-100 text-success-800' : 'bg-danger-100 text-danger-700'
                        }`}
                      >
                        {d.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {d.status !== 'RESOLVED' ? (
                        <button
                          type="button"
                          disabled={resolveMutation.isPending}
                          onClick={() => handleResolve(d)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-fg/45">Closed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
