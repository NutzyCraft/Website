import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Compass,
  FolderKanban,
  Loader2,
  Lock,
  MessageSquare,
  ShieldCheck,
  Star,
  Wallet,
  ArrowRight,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { KycStatusBanner, normalizeKycStatus } from '@/components/freelancer/KycStatusBanner';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, avatarFallback, formatCurrencyLkr } from '@/lib/api';
import type { FreelancerStatsDTO } from '@/types/api';

export function FreelancerDashboardPage() {
  const { backendUser } = useAuth();

  const { data, isLoading, error } = useQuery<FreelancerStatsDTO>({
    queryKey: ['freelancer', 'dashboard'],
    queryFn: () => apiFetch<FreelancerStatsDTO>('/api/dashboard/freelancer'),
  });

  const kycStatus = normalizeKycStatus(data?.kycStatus);
  const isKycVerified = Boolean(data?.kycVerified || kycStatus === 'APPROVED');

  return (
    <DashboardLayout
      role="FREELANCER"
      title={`Welcome back, ${backendUser?.fullName?.split(' ')[0] || 'Freelancer'}!`}
      subtitle="Track your active contracts, earnings, and newly posted opportunities"
      actions={
        isLoading || isKycVerified ? (
          <Link
            to="/freelancer/find-jobs"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brown text-white text-sm font-bold hover:bg-brown-dark shadow-sm"
          >
            <Compass className="w-4 h-4" /> Browse Jobs
          </Link>
        ) : (
          <Link
            to="/freelancer/verify-identity"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-bold hover:bg-amber-700 shadow-sm"
          >
            <ShieldCheck className="w-4 h-4" /> {kycStatus === 'PENDING' ? 'KYC Under Review' : 'Verify Identity'}
          </Link>
        )
      }
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-brown/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-caramel" /> Loading your dashboard...
        </div>
      ) : error ? (
        <div className="glass-panel p-8 text-center text-red-600 font-semibold">
          Unable to load dashboard stats right now.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Identity Verification Status */}
          <KycStatusBanner
            status={data?.kycStatus}
            rejectionReason={data?.kycRejectionReason}
            dismissed={data?.kycBannerDismissed}
          />

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase tracking-wide">Total Earnings</p>
                <p className="text-xl font-extrabold text-brown-dark">{formatCurrencyLkr(data?.totalEarnings)}</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <FolderKanban className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase tracking-wide">Active Contracts</p>
                <p className="text-2xl font-extrabold text-brown-dark">{data?.activeJobs ?? 0}</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase tracking-wide">Completed Jobs</p>
                <p className="text-2xl font-extrabold text-brown-dark">{data?.completedJobs ?? 0}</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Star className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase tracking-wide">Average Rating</p>
                <p className="text-2xl font-extrabold text-brown-dark">
                  {data?.rating ? Number(data.rating).toFixed(1) : 'New'}
                </p>
              </div>
            </div>
          </div>

          {/* Active Orders & Recent Messages */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 glass-panel p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-extrabold text-brown-dark flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-caramel" /> Active Orders
                </h2>
                <Link to="/freelancer/proposals" className="text-xs font-bold text-caramel hover:underline">
                  View My Proposals
                </Link>
              </div>

              {!data?.activeOrders?.length ? (
                <div className="py-10 text-center text-brown/60 text-sm">
                  No active contracts yet.{' '}
                  <Link to="/freelancer/find-jobs" className="text-caramel font-bold hover:underline">
                    Browse open jobs
                  </Link>{' '}
                  to submit a proposal.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.activeOrders.map((job) => (
                    <div
                      key={job.id}
                      className="p-4 rounded-xl bg-white/80 border border-brown/10 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <h3 className="font-extrabold text-brown-dark text-sm">{job.title}</h3>
                        <p className="text-xs text-brown/65 mt-0.5">
                          Client: {job.client?.deletedAt ? 'User Deleted' : job.client?.fullName || 'Client'} &bull;{' '}
                          Budget: {formatCurrencyLkr(job.budget)}
                        </p>
                      </div>
                      <Link
                        to={`/freelancer/track-job?jobId=${job.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark"
                      >
                        Open Workspace <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-panel p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-extrabold text-brown-dark flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-caramel" /> Recent Messages
                </h2>
                <Link to="/freelancer/messages" className="text-xs font-bold text-caramel hover:underline">
                  Inbox
                </Link>
              </div>

              {!data?.recentMessages?.length ? (
                <p className="py-8 text-center text-sm text-brown/60">No conversations yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.recentMessages.map((msg) => (
                    <Link
                      key={msg.userId}
                      to={`/freelancer/messages?userId=${msg.userId}&name=${encodeURIComponent(msg.name)}`}
                      className="flex items-center gap-3 p-3 rounded-xl bg-white/75 border border-brown/10 hover:border-caramel/40 transition-colors"
                    >
                      <img
                        src={avatarFallback(msg.name, 40)}
                        alt={msg.name}
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm text-brown-dark truncate">{msg.name}</div>
                        <div className="text-xs text-brown/60 truncate">{msg.lastMessage}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recommended Jobs */}
          <div className="glass-panel p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-brown-dark flex items-center gap-2">
                {!isKycVerified && <Lock className="w-4 h-4 text-brown/50" />}
                Recommended Open Jobs
              </h2>
              {isKycVerified && (
                <Link to="/freelancer/find-jobs" className="text-xs font-bold text-caramel hover:underline">
                  See All Jobs
                </Link>
              )}
            </div>
            {!isKycVerified ? (
              <div className="rounded-xl border border-dashed border-brown/20 bg-white/60 p-8 text-center space-y-2">
                <Lock className="w-7 h-7 text-caramel mx-auto" />
                <p className="text-sm font-extrabold text-brown-dark">Job applications are locked until verified</p>
                <p className="text-xs text-brown/65 max-w-md mx-auto">
                  Complete your identity verification (KYC) and wait for admin approval to browse jobs, submit proposals, and make your profile public.
                </p>
                <Link
                  to="/freelancer/verify-identity"
                  className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {kycStatus === 'PENDING' ? 'View KYC Status' : 'Verify Identity'}
                </Link>
              </div>
            ) : !data?.recommendedJobs?.length ? (
              <p className="text-sm text-brown/60 py-6 text-center">No open jobs available right now.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.recommendedJobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 rounded-xl bg-white/80 border border-brown/10 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-caramel/15 text-brown-dark mb-2">
                        {job.category || 'General'}
                      </span>
                      <h3 className="font-extrabold text-brown-dark text-sm line-clamp-1">{job.title}</h3>
                      <p className="text-xs text-brown/65 line-clamp-2 mt-1">{job.description || 'No description.'}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-brown/10">
                      <span className="text-xs font-extrabold text-emerald-700">{formatCurrencyLkr(job.budget)}</span>
                      <Link
                        to={`/freelancer/apply?jobId=${job.id}`}
                        className="text-xs font-bold text-caramel hover:underline"
                      >
                        Apply Now &rarr;
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
