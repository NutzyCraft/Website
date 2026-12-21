import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bell, Loader2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { apiFetch } from '@/lib/api';
import type { NotificationDTO } from '@/types/api';

function normalizeLegacyLink(link?: string | null): string | null {
  if (!link) return null;
  if (link.startsWith('/')) return link;
  return `/${link}`;
}

export function AdminNotificationsPage() {
  const { data: notifications = [], isLoading } = useQuery<NotificationDTO[]>({
    queryKey: ['admin', 'notifications'],
    queryFn: () => apiFetch<NotificationDTO[]>('/api/admin/notifications'),
  });

  return (
    <DashboardLayout
      role="ADMIN"
      title="Admin Notifications"
      subtitle="Platform events, payouts queued, disputes, and system alerts"
    >
      <div className="glass-panel p-6 max-w-4xl">
        {isLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading admin alerts...
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-12 text-center text-fg/60 space-y-2">
            <Bell className="w-10 h-10 text-brand-strong mx-auto opacity-70" />
            <p className="font-bold">No platform notifications yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => {
              const target = normalizeLegacyLink(n.link);
              const dateStr = n.createdAt || n.date;
              return (
                <div
                  key={n.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    n.read ? 'bg-surface/75 border-line-warm/10' : 'bg-warning-50/70 border-brand-strong/30'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="font-extrabold text-sm text-fg-strong">{n.title}</span>
                    <span className="text-xs text-fg/55">
                      {dateStr ? new Date(dateStr).toLocaleString() : ''}
                    </span>
                  </div>
                  <p className="text-xs text-fg/75 leading-relaxed">{n.message}</p>
                  {target && (
                    <Link to={target} className="inline-block mt-2 text-xs font-bold text-brand-strong hover:underline">
                      Open Related Item &rarr;
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
