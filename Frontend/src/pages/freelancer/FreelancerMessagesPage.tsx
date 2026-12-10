import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { MessagesView } from '@/components/shared/MessagesView';

export function FreelancerMessagesPage() {
  return (
    <DashboardLayout
      role="FREELANCER"
      title="Messages"
      subtitle="Chat in real time with clients and share deliverables"
    >
      <MessagesView />
    </DashboardLayout>
  );
}
