import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, FileText, Info, MessageSquare } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import type { NotificationDTO } from '../../types/api';

function resolveSpaLink(link: string): string {
  if (link.startsWith('http://') || link.startsWith('https://')) return link;
  return link.startsWith('/') ? link : `/${link}`;
}

export function NotificationsView() {
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiFetch<NotificationDTO[]>('/api/notifications'),
  });

  const markAllMutation = useMutation({
    mutationFn: () => apiFetch<void>('/api/notifications/mark-all-read', { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/api/notifications/${id}/read`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => markAllMutation.mutate()}
          disabled={markAllMutation.isPending}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-bold text-text-main hover:border-primary"
        >
          <CheckCheck className="h-4 w-4 text-primary" /> Mark All Read
        </button>
      </div>

      <div className="glass-card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-text-muted">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="p-8 text-center text-sm text-text-muted">No new notifications.</div>
        ) : (
          notifications.map((n) => {
            const Icon =
              n.type === 'proposal'
                ? FileText
                : n.type === 'message'
                  ? MessageSquare
                  : n.type === 'INFO'
                    ? Info
                    : Bell;
            const dateStr = n.createdAt ? new Date(n.createdAt).toLocaleString() : n.date || '';
            const target = n.link ? resolveSpaLink(n.link) : null;
            const isExternal = target?.startsWith('http');

            return (
              <div
                key={n.id}
                onClick={() => {
                  if (!n.read) markReadMutation.mutate(n.id);
                }}
                className={`flex items-start gap-4 border-b border-stone-100 p-5 transition ${
                  n.read ? 'bg-white' : 'bg-[#FFF9F5]'
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-bold text-text-main">
                    <span>{n.title}</span>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}
                  </div>
                  <p className="mt-0.5 text-sm text-text-muted">{n.message}</p>
                  {dateStr && <div className="mt-1 text-xs text-stone-400">{dateStr}</div>}
                  {target &&
                    (isExternal ? (
                      <a
                        href={target}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2.5 inline-block rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-white"
                      >
                        View Details
                      </a>
                    ) : (
                      <Link
                        to={target}
                        className="mt-2.5 inline-block rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-white"
                      >
                        View Details
                      </Link>
                    ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
