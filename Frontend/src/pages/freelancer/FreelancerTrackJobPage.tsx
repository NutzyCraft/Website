import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { JobTracker } from '@/components/shared/JobTracker';

export function FreelancerTrackJobPage() {
  return (
    <DashboardLayout
      role="FREELANCER"
      title="Project Workspace"
      subtitle="Deliver milestones, upload project files, and collaborate with your client"
    >
      <JobTracker mode="freelancer" />
    </DashboardLayout>
  );
}
