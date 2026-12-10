import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { JobTracker } from '@/components/shared/JobTracker';

export function AdminTrackJobPage() {
  return (
    <DashboardLayout
      role="ADMIN"
      title="Project Oversight"
      subtitle="Inspect milestones, deliverables, and timeline progress as administrator"
    >
      <JobTracker mode="admin" />
    </DashboardLayout>
  );
}
