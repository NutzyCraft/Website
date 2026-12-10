import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PlusCircle } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { apiFetch } from '../../lib/api';
import type { JobWithProposalsDTO } from '../../types/api';

export function ClientMyJobsPage() {
  const { data: jobs = [], isLoading, isError } = useQuery({
    queryKey: ['my-jobs'],
    queryFn: () => apiFetch<JobWithProposalsDTO[]>('/api/jobs/my-jobs'),
  });

  return (
    <DashboardLayout
      role="CLIENT"
      title="My Jobs"
      subtitle="View proposals and track progress on your posted jobs."
      actions={
        <Link
          to="/client/post-job"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-heading text-sm font-bold text-white"
        >
          <PlusCircle className="h-4 w-4" /> Post a Job
        </Link>
      }
    >
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/70 text-xs uppercase text-text-muted">
                <th className="px-5 py-4">Job Title</th>
                <th className="px-4 py-4">Posted</th>
                <th className="px-4 py-4">Proposals</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-text-muted">
                    Loading jobs...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-red-500">
                    Failed to load jobs.
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-text-muted">
                    No jobs posted yet.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id} className="border-b border-stone-100">
                    <td className="px-5 py-4 font-bold">{job.title}</td>
                    <td className="px-4 py-4 text-text-muted">
                      {job.postedAt ? new Date(job.postedAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-4 font-semibold">{job.proposalCount}</td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800">
                        {job.status || 'OPEN'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/client/jobs/proposals?jobId=${job.id}`}
                          className="rounded-full border border-stone-300 px-3.5 py-1.5 text-xs font-bold text-text-main hover:border-primary"
                        >
                          View Proposals
                        </Link>
                        <Link
                          to={`/client/jobs/track?jobId=${job.id}`}
                          className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-white hover:bg-primary-dark"
                        >
                          Track
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
