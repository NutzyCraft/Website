import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { JobTracker } from '@/components/shared/JobTracker';

export function ClientTrackJobPage() {
  return (
    <DashboardLayout
      role="CLIENT"
      title="Project Workspace"
      subtitle="Track milestones, escrow funding, shared deliverables, and project status"
    >
      <JobTracker mode="client" />
    </DashboardLayout>
  );
}
