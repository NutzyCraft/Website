import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { NotificationsView } from '@/components/shared/NotificationsView';

export function ClientNotificationsPage() {
  return (
    <DashboardLayout
      role="CLIENT"
      title="Notifications"
      subtitle="Stay updated on proposals, milestones, and messages"
    >
      <NotificationsView />
    </DashboardLayout>
  );
}
