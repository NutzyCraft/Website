import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, Eye, PlusCircle, Users, Wallet } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { apiFetch, avatarFallback } from '../../lib/api';
import type { ClientDashboardDTO } from '../../types/api';

export function ClientDashboardPage() {
  const { backendUser, clerkFullName } = useAuth();
  const firstName = (backendUser?.fullName || clerkFullName || 'there').split(' ')[0];

  const { data, isLoading } = useQuery({
    queryKey: ['client-dashboard'],
    queryFn: () => apiFetch<ClientDashboardDTO>('/api/dashboard/client'),
  });

  const stats = [
    { label: 'Active Jobs', value: data?.activeJobs ?? 0, icon: Briefcase, color: 'bg-sky-100 text-sky-700' },
    { label: 'Total Hires', value: data?.totalHires ?? 0, icon: Users, color: 'bg-emerald-100 text-emerald-700' },
    { label: 'Total Spent', value: `Rs ${data?.totalSpent ?? 0}`, icon: Wallet, color: 'bg-amber-100 text-amber-800' },
    { label: 'Total Jobs', value: data?.jobViews ?? 0, icon: Eye, color: 'bg-purple-100 text-purple-700' },
  ];

  return (
    <DashboardLayout
      role="CLIENT"
      title={`Welcome back, ${firstName}! 👋`}
      subtitle="Manage your projects, proposals, and talent."
      actions={
        <Link
          to="/client/post-job"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-heading text-sm font-bold text-white shadow-sm hover:bg-primary-dark"
        >
          <PlusCircle className="h-4 w-4" /> Post a Job
        </Link>
      }
    >
      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="glass-card flex items-center gap-4 p-5">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${s.color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase text-text-muted">{s.label}</div>
                <div className="font-heading text-2xl font-extrabold text-text-main">
                  {isLoading ? '...' : s.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="glass-card overflow-hidden p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-extrabold">Active Projects</h2>
            <Link to="/client/jobs" className="text-xs font-bold text-primary hover:underline">
              View All →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs uppercase text-text-muted">
                  <th className="py-3 pr-4">Project</th>
                  <th className="py-3 pr-4">Freelancer</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Budget</th>
                  <th className="py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {!data?.activeProjects?.length ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-text-muted">
                      No active projects found.
                    </td>
                  </tr>
                ) : (
                  data.activeProjects.map((job) => {
                    const freelancerName = job.freelancer?.fullName || 'Not Assigned';
                    return (
                      <tr key={job.id} className="border-b border-stone-100">
                        <td className="py-3.5 pr-4 font-bold">{job.title}</td>
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-2">
                            <img
                              src={avatarFallback(freelancerName, 64)}
                              alt={freelancerName}
                              className="h-6 w-6 rounded-full object-cover"
                            />
                            <span>{freelancerName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800">
                            {job.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 font-semibold">Rs {job.budget ?? 0}</td>
                        <td className="py-3.5">
                          <Link
                            to={`/client/jobs/track?jobId=${job.id}`}
                            className="rounded-full border border-primary px-3 py-1 text-xs font-bold text-text-main hover:bg-primary hover:text-white"
                          >
                            Track
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-extrabold">Recent Messages</h2>
            <Link to="/client/messages" className="text-xs font-bold text-primary hover:underline">
              Open Inbox →
            </Link>
          </div>
          {!data?.recentMessages?.length ? (
            <p className="py-8 text-center text-sm text-text-muted">No recent messages.</p>
          ) : (
            <div className="space-y-3">
              {data.recentMessages.map((msg) => (
                <Link
                  key={msg.userId}
                  to={`/client/messages?userId=${msg.userId}&name=${encodeURIComponent(msg.name)}`}
                  className="flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-stone-50"
                >
                  <img src={avatarFallback(msg.name, 64)} alt={msg.name} className="h-10 w-10 rounded-full object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold">{msg.name}</div>
                    <div className="truncate text-xs text-text-muted">{msg.lastMessage}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
