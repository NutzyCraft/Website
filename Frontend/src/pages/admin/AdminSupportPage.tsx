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
          <div className="p-12 flex items-center justify-center gap-2 text-brown/70 font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-caramel" /> Loading support tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center text-brown/65 space-y-2">
            <LifeBuoy className="w-10 h-10 text-emerald-500 mx-auto" />
            <p className="font-bold">No support tickets found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 text-xs font-extrabold text-brown/70 uppercase">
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
              <tbody className="divide-y divide-brown/10">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-white/60">
                    <td className="px-6 py-3.5 text-xs font-bold text-brown/65">#{t.id}</td>
                    <td className="px-6 py-3.5 font-bold text-brown-dark">{t.senderName}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-cream text-brown-dark text-xs font-extrabold">
                        {t.role}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-brown/85 max-w-md font-semibold">{t.subject}</td>
                    <td className="px-6 py-3.5 text-xs text-brown/70">
                      {t.date ? new Date(t.date).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                          t.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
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
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-brown/45">Resolved</span>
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
