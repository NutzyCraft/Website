import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch, avatarFallback } from '@/lib/api';
import type { DeletedUserItem } from '@/types/api';

export function AdminDeletedUsersPage() {
  const queryClient = useQueryClient();
  const { alert, confirm, toast } = useNotify();

  const { data: users = [], isLoading } = useQuery<DeletedUserItem[]>({
    queryKey: ['admin', 'deleted-users'],
    queryFn: () => apiFetch<DeletedUserItem[]>('/api/admin/users/deleted'),
  });

  const restoreMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/admin/users/${id}/restore`, { method: 'PUT' }),
    onSuccess: async () => {
      toast('User restored successfully.', 'success');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'deleted-users'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to restore user.', 'error');
    },
  });

  const permanentMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/admin/users/${id}/permanent`, { method: 'DELETE' }),
    onSuccess: async () => {
      toast('User permanently deleted.', 'success');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'deleted-users'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to permanently delete user.', 'error');
    },
  });

  const handleRestore = async (user: DeletedUserItem) => {
    const ok = await confirm(`Restore account for ${user.fullName} (${user.email})?`, 'warning');
    if (ok) restoreMutation.mutate(user.id);
  };

  const handlePermanentDelete = async (user: DeletedUserItem) => {
    const warning =
      user.daysSinceDeletion < 30
        ? `Only ${user.daysSinceDeletion} days have passed (recommended 30-day retention). Permanently delete ${user.fullName} forever?`
        : `Permanently purge all records for ${user.fullName}? This cannot be undone.`;
    const ok = await confirm(warning, 'warning');
    if (ok) permanentMutation.mutate(user.id);
  };

  return (
    <DashboardLayout
      role="ADMIN"
      title="Deleted Users Archive"
      subtitle="Restore soft-deleted accounts or permanently purge expired records"
      actions={
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-line-warm/20 bg-surface/80 text-xs font-bold text-fg-strong hover:bg-surface"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Users
        </Link>
      }
    >
      <div className="glass-panel overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading archive...
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-fg/65 space-y-2">
            <CheckCircle2 className="w-10 h-10 text-success-500 mx-auto" />
            <p className="font-bold">No soft-deleted users found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-canvas/60 text-xs font-extrabold text-fg/70 uppercase">
                <tr>
                  <th className="px-6 py-3.5">User</th>
                  <th className="px-6 py-3.5">Email</th>
                  <th className="px-6 py-3.5">Role</th>
                  <th className="px-6 py-3.5">Deleted Date</th>
                  <th className="px-6 py-3.5">Days Ago</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-warm/10">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface/60">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={avatarFallback(u.fullName, 36)}
                          alt={u.fullName}
                          className="w-9 h-9 rounded-full object-cover shrink-0"
                        />
                        <div>
                          <div className="font-extrabold text-fg-strong">{u.fullName || 'Unknown'}</div>
                          <div className="text-xs text-fg/55">ID: {u.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-fg/75">{u.email}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-canvas text-fg-strong text-xs font-extrabold">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-fg/70">
                      {u.deletedAt ? new Date(u.deletedAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`font-extrabold text-xs ${
                          u.daysSinceDeletion >= 30 ? 'text-danger-600' : 'text-warning-600'
                        }`}
                      >
                        {u.daysSinceDeletion} days
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={restoreMutation.isPending}
                        onClick={() => handleRestore(u)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-line-warm/20 bg-surface text-xs font-bold text-fg-strong hover:bg-canvas cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Restore
                      </button>
                      <button
                        type="button"
                        disabled={permanentMutation.isPending}
                        onClick={() => handlePermanentDelete(u)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-danger-600 text-on-brand text-xs font-bold hover:bg-danger-solid-hover cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Forever
                      </button>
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
