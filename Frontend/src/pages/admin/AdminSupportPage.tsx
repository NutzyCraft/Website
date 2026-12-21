import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, LifeBuoy, Loader2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch } from '@/lib/api';
import type { AdminSupportDTO } from '@/types/api';

export function AdminSupportPage() {
  const queryClient = useQueryClient();
  const { alert, confirm, toast } = useNotify();

  const { data: tickets = [], isLoading } = useQuery<AdminSupportDTO[]>({
    queryKey: ['admin', 'support'],
    queryFn: () => apiFetch<AdminSupportDTO[]>('/api/admin/support'),
  });

  const resolveMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/admin/support/${id}/resolve`, { method: 'PUT' }),
    onSuccess: async () => {
      toast('Support ticket marked resolved.', 'success');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'support'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to resolve ticket.', 'error');
    },
  });

  const handleResolve = async (t: AdminSupportDTO) => {
    const ok = await confirm(`Mark support ticket #${t.id} ("${t.subject}") as RESOLVED?`, 'warning');
    if (ok) resolveMutation.mutate(t.id);
  };

  return (
    <DashboardLayout
      role="ADMIN"
      title="Support Messages"
      subtitle="Review and resolve incoming support requests from clients and freelancers"
    >
      <div className="glass-panel overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading support tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center text-fg/65 space-y-2">
            <LifeBuoy className="w-10 h-10 text-success-500 mx-auto" />
            <p className="font-bold">No support tickets found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-canvas/60 text-xs font-extrabold text-fg/70 uppercase">
                <tr>
                  <th className="px-6 py-3.5">ID</th>
                  <th className="px-6 py-3.5">Sender</th>
                  <th className="px-6 py-3.5">Role</th>
                  <th className="px-6 py-3.5">Subject</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-warm/10">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-surface/60">
                    <td className="px-6 py-3.5 text-xs font-bold text-fg/65">#{t.id}</td>
                    <td className="px-6 py-3.5 font-bold text-fg-strong">{t.senderName}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-canvas text-fg-strong text-xs font-extrabold">
                        {t.role}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-fg/85 max-w-md font-semibold">{t.subject}</td>
                    <td className="px-6 py-3.5 text-xs text-fg/70">
                      {t.date ? new Date(t.date).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                          t.status === 'RESOLVED' ? 'bg-success-100 text-success-800' : 'bg-warning-100 text-warning-800'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {t.status !== 'RESOLVED' ? (
                        <button
                          type="button"
                          disabled={resolveMutation.isPending}
                          onClick={() => handleResolve(t)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-success-600 text-on-brand text-xs font-bold hover:bg-success-solid-hover cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-fg/45">Resolved</span>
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
