import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Ban, CheckCircle2, Eye, Loader2, Search, Trash2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch, avatarFallback } from '@/lib/api';
import type { AdminUserDTO } from '@/types/api';

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const { alert, confirm, toast } = useNotify();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const { data: users = [], isLoading } = useQuery<AdminUserDTO[]>({
    queryKey: ['admin', 'users'],
    queryFn: () => apiFetch<AdminUserDTO[]>('/api/admin/users'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      apiFetch(`/api/admin/users/${id}/status?active=${active}`, { method: 'PUT' }),
    onSuccess: async (_data, variables) => {
      toast(variables.active ? 'User activated.' : 'User suspended.', 'success');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to update user status.', 'error');
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role?.toUpperCase() !== roleFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, search, roleFilter]);

  const handleToggle = async (u: AdminUserDTO) => {
    const ok = await confirm(
      `${u.active ? 'Suspend' : 'Reactivate'} account for ${u.name} (${u.email})?`,
      'warning',
    );
    if (!ok) return;
    toggleMutation.mutate({ id: u.id, active: !u.active });
  };

  return (
    <DashboardLayout
      role="ADMIN"
      title="User Management"
      subtitle="View platform accounts, inspect profiles, and manage account status"
      actions={
        <Link
          to="/admin/deleted-users"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100"
        >
          <Trash2 className="w-3.5 h-3.5" /> Deleted Users Archive
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-brown/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name or email..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-brown/20 bg-white/90 text-sm text-brown-dark focus:outline-none focus:border-caramel"
            />
          </div>

          <div className="flex gap-2">
            {['ALL', 'CLIENT', 'FREELANCER', 'ADMIN'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  roleFilter === r
                    ? 'bg-brown text-white'
                    : 'bg-white/80 text-brown/75 border border-brown/15 hover:bg-cream'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-panel overflow-hidden">
          {isLoading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-brown/70 font-semibold">
              <Loader2 className="w-5 h-5 animate-spin text-caramel" /> Loading users...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream/60 text-xs font-extrabold text-brown/70 uppercase">
                  <tr>
                    <th className="px-6 py-3.5">User</th>
                    <th className="px-6 py-3.5">Role</th>
                    <th className="px-6 py-3.5">Joined</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brown/10">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-brown/60">
                        No users match your filter.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((u) => (
                      <tr key={u.id} className="hover:bg-white/60">
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <img
                              src={avatarFallback(u.name, 38)}
                              alt={u.name}
                              className="w-9 h-9 rounded-full object-cover shrink-0"
                            />
                            <div>
                              <div className="font-extrabold text-brown-dark">{u.name}</div>
                              <div className="text-xs text-brown/60">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-cream text-brown-dark text-xs font-extrabold">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-brown/70">
                          {u.joinedAt ? new Date(u.joinedAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                              u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {u.active ? 'ACTIVE' : 'SUSPENDED'}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right space-x-2 whitespace-nowrap">
                          {(u.role === 'CLIENT' || u.role === 'FREELANCER') && (
                            <Link
                              to={`/admin/view-profile?userId=${u.id}&role=${u.role}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-brown/20 bg-white text-xs font-bold text-brown-dark hover:bg-cream"
                            >
                              <Eye className="w-3.5 h-3.5" /> View
                            </Link>
                          )}
                          {u.role !== 'ADMIN' && (
                            <button
                              type="button"
                              disabled={toggleMutation.isPending}
                              onClick={() => handleToggle(u)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                                u.active
                                  ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
                              }`}
                            >
                              {u.active ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                              {u.active ? 'Suspend' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
