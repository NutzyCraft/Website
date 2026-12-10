import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { MessagesView } from '@/components/shared/MessagesView';

export function ClientMessagesPage() {
  return (
    <DashboardLayout
      role="CLIENT"
      title="Messages"
      subtitle="Chat in real time with freelancers and share project files"
    >
      <MessagesView />
    </DashboardLayout>
  );
}
