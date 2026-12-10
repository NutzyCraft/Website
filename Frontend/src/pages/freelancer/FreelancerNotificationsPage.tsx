import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { NotificationsView } from '@/components/shared/NotificationsView';

export function FreelancerNotificationsPage() {
  return (
    <DashboardLayout
      role="FREELANCER"
      title="Notifications"
      subtitle="Updates on job awards, milestone releases, payouts, and messages"
    >
      <NotificationsView />
    </DashboardLayout>
  );
}
