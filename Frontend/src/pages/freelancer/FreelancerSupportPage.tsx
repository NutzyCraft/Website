import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SupportView } from '@/components/shared/SupportView';

export function FreelancerSupportPage() {
  return (
    <DashboardLayout
      role="FREELANCER"
      title="Help & Support"
      subtitle="Contact support or browse answers to common freelancer questions"
    >
      <SupportView role="FREELANCER" />
    </DashboardLayout>
  );
}
