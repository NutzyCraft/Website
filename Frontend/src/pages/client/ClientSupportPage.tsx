import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SupportView } from '@/components/shared/SupportView';

export function ClientSupportPage() {
  return (
    <DashboardLayout
      role="CLIENT"
      title="Help & Support"
      subtitle="Submit a support ticket or browse answers to common client questions"
    >
      <SupportView role="CLIENT" />
    </DashboardLayout>
  );
}
