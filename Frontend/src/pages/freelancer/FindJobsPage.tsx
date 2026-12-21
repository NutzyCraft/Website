import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Briefcase, Clock, Loader2, Search, Tag } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { KycLockedGate } from '@/components/freelancer/KycStatusBanner';
import { apiFetch, formatCurrencyLkr } from '@/lib/api';
import type { FreelancerMyProfileDTO, JobDTO } from '@/types/api';

const CATEGORIES = ['All', 'Web Development', 'Mobile App', 'UI/UX Design', 'Graphics & Branding', 'Video & Animation', 'Writing & Content'];

export function FindJobsPage() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { data: profile, isLoading: loadingProfile } = useQuery<FreelancerMyProfileDTO>({
    queryKey: ['freelancer', 'me'],
    queryFn: () => apiFetch<FreelancerMyProfileDTO>('/api/freelancers/me'),
  });

  const isKycVerified = Boolean(profile?.kycVerified || profile?.kycStatus === 'APPROVED');

  const { data: jobs = [], isLoading } = useQuery<JobDTO[]>({
    queryKey: ['jobs', 'open'],
    queryFn: () => apiFetch<JobDTO[]>('/api/jobs'),
    enabled: isKycVerified,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (job.status && job.status.toUpperCase() !== 'OPEN') return false;
      if (selectedCategory !== 'All' && job.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        (job.description || '').toLowerCase().includes(q) ||
        (job.category || '').toLowerCase().includes(q)
      );
    });
  }, [jobs, search, selectedCategory]);

  return (
    <DashboardLayout
      role="FREELANCER"
      title="Browse Open Jobs"
      subtitle="Find high-value freelance projects posted by verified clients"
    >
      {loadingProfile ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Checking verification status...
        </div>
      ) : !isKycVerified ? (
        <KycLockedGate
          status={profile?.kycStatus}
          rejectionReason={profile?.kycRejectionReason}
          feature="browsing and applying for jobs"
        />
      ) : (
      <div className="space-y-6">
        {/* Search & Filter Bar */}
        <div className="glass-panel p-4 sm:p-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-fg/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search jobs by title, keyword, or skill..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/90 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-brand-ink text-on-brand'
                    : 'bg-surface/80 text-fg/75 border border-line-warm/15 hover:bg-canvas'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Jobs List */}
        {isLoading ? (
          <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading open jobs...
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-panel p-12 text-center text-fg/65 space-y-2">
            <Briefcase className="w-10 h-10 text-brand-strong mx-auto opacity-70" />
            <p className="font-bold">No matching open jobs found.</p>
            <p className="text-xs">Try clearing your filters or checking back shortly.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((job) => (
              <div key={job.id} className="glass-card p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-strong/15 text-fg-strong text-xs font-bold">
                      <Tag className="w-3 h-3" /> {job.category || 'General'}
                    </span>
                    <span className="text-xs text-fg/55 font-semibold">
                      {job.postedAt ? new Date(job.postedAt).toLocaleDateString() : 'Recent'}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-fg-strong mb-2">{job.title}</h3>
                  <p className="text-sm text-fg/75 line-clamp-3 leading-relaxed">
                    {job.description || 'No description provided.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-line-warm/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs font-bold">
                    <span className="text-success-700 text-sm font-extrabold">{formatCurrencyLkr(job.budget)}</span>
                    {job.duration && (
                      <span className="inline-flex items-center gap-1 text-fg/65">
                        <Clock className="w-3.5 h-3.5" /> {job.duration}
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/freelancer/apply?jobId=${job.id}`}
                    className="px-4 py-2 rounded-xl bg-brand-ink text-on-brand text-xs font-bold hover:bg-brand-ink-hover"
                  >
                    Apply Now
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </DashboardLayout>
  );
}
