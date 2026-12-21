import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ExternalLink, Loader2, Search } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { apiFetch, formatCurrencyLkr } from '@/lib/api';
import type { AdminJobDTO } from '@/types/api';

export function AdminJobsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: jobs = [], isLoading } = useQuery<AdminJobDTO[]>({
    queryKey: ['admin', 'jobs'],
    queryFn: () => apiFetch<AdminJobDTO[]>('/api/admin/jobs'),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) => {
      if (statusFilter !== 'ALL' && j.status?.toUpperCase() !== statusFilter) return false;
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        j.clientName.toLowerCase().includes(q) ||
        j.freelancerName.toLowerCase().includes(q)
      );
    });
  }, [jobs, search, statusFilter]);

  return (
    <DashboardLayout
      role="ADMIN"
      title="Job Tracking & Oversight"
      subtitle="Monitor every marketplace job, assigned freelancer, and milestone progress"
    >
      <div className="space-y-5">
        <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-fg/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search jobs by title, client, or freelancer..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-line-warm/20 bg-surface/90 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {['ALL', 'OPEN', 'IN_PROGRESS', 'COMPLETED'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  statusFilter === s
                    ? 'bg-brand-ink text-on-brand'
                    : 'bg-surface/80 text-fg/75 border border-line-warm/15 hover:bg-canvas'
                }`}
              >
                {s.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-panel overflow-hidden">
          {isLoading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
              <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading platform jobs...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-canvas/60 text-xs font-extrabold text-fg/70 uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Job Title</th>
                    <th className="px-6 py-3.5">Client</th>
                    <th className="px-6 py-3.5">Freelancer</th>
                    <th className="px-6 py-3.5">Budget / Value</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-warm/10">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-fg/60">
                        No jobs match your filter.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((j) => (
                      <tr key={j.id} className="hover:bg-surface/60">
                        <td className="px-6 py-3.5 font-extrabold text-fg-strong">{j.title}</td>
                        <td className="px-6 py-3.5 text-xs">
                          {j.clientUserId ? (
                            <Link
                              to={`/admin/view-profile?userId=${j.clientUserId}&role=CLIENT`}
                              className="font-bold text-brand-strong hover:underline"
                            >
                              {j.clientName}
                            </Link>
                          ) : (
                            <span className="text-fg/70">{j.clientName}</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-xs">
                          {j.freelancerUserId ? (
                            <Link
                              to={`/admin/view-profile?userId=${j.freelancerUserId}&role=FREELANCER`}
                              className="font-bold text-brand-strong hover:underline"
                            >
                              {j.freelancerName}
                            </Link>
                          ) : (
                            <span className="text-fg/65">{j.freelancerName}</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 font-extrabold text-success-700">
                          {formatCurrencyLkr(j.value)}
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-canvas text-fg-strong text-xs font-extrabold">
                            {j.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <Link
                            to={`/admin/track-job?jobId=${j.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-ink text-on-brand text-xs font-bold hover:bg-brand-ink-hover"
                          >
                            Inspect <ExternalLink className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
