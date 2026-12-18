import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  DollarSign,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Users,
  ArrowRight,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { apiFetch, avatarFallback, formatCurrencyLkr } from '@/lib/api';
import type { DashboardStatsDTO } from '@/types/api';

export function AdminDashboardPage() {
  const { data, isLoading, error } = useQuery<DashboardStatsDTO>({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => apiFetch<DashboardStatsDTO>('/api/admin/dashboard/stats'),
  });

  return (
    <DashboardLayout
      role="ADMIN"
      title="Admin Command Center"
      subtitle="Platform-wide telemetry, users, contracts, payouts, and dispute oversight"
      actions={
        <Link
          to="/admin/finance"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brown text-white text-sm font-bold hover:bg-brown-dark"
        >
          <DollarSign className="w-4 h-4" /> Finance & Payouts
        </Link>
      }
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-brown/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-caramel" /> Loading admin overview...
        </div>
      ) : error ? (
        <div className="glass-panel p-8 text-center text-red-600 font-semibold">
          Unable to load admin statistics.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Welcome Banner */}
          <div className="glass-panel p-6 flex flex-col sm:flex-row items-center justify-between gap-6 bg-gradient-to-r from-amber-50/90 via-cream/80 to-white">
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-brown text-white text-xs font-extrabold uppercase tracking-wide">
                Super Admin Operations
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-brown-dark">
                Nutzy Craft Platform Health & Operations
              </h2>
              <p className="text-sm text-brown/75 max-w-xl">
                Monitor client escrow payments, process subcontractor payouts, review support tickets, and keep users
                verified across the marketplace.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link
                  to="/admin/users"
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-brown/15 text-xs font-bold text-brown-dark hover:border-caramel"
                >
                  Manage Users
                </Link>
                <Link
                  to="/admin/kyc"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> KYC Verification
                  {(data?.pendingKycCount ?? 0) > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-white text-emerald-800 text-[10px] font-extrabold">
                      {data?.pendingKycCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/admin/jobs"
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-brown/15 text-xs font-bold text-brown-dark hover:border-caramel"
                >
                  Track Jobs
                </Link>
                <Link
                  to="/admin/disputes"
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-brown/15 text-xs font-bold text-brown-dark hover:border-caramel"
                >
                  Disputes
                </Link>
                <Link
                  to="/admin/support"
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-brown/15 text-xs font-bold text-brown-dark hover:border-caramel"
                >
                  Support Tickets
                </Link>
              </div>
            </div>
            <img
              src="/admin_illustration.png"
              alt="Admin Control"
              className="w-40 sm:w-48 h-auto object-contain shrink-0 drop-shadow-sm"
            />
          </div>

          {/* Pending KYC Alert */}
          {(data?.pendingKycCount ?? 0) > 0 && (
            <Link
              to="/admin/kyc"
              className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 hover:border-amber-300 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-amber-900">
                    {data?.pendingKycCount} Freelancer KYC Verification{(data?.pendingKycCount ?? 0) === 1 ? '' : 's'} Pending
                  </h3>
                  <p className="text-xs text-amber-800/85">
                    Review submitted identity documents so approved freelancers can go public and apply for jobs.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-900">
                Review Queue <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          )}

          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase">Total Users</p>
                <p className="text-2xl font-extrabold text-brown-dark">{data?.totalUsers ?? 0}</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Briefcase className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase">Active Jobs</p>
                <p className="text-2xl font-extrabold text-brown-dark">{data?.activeJobs ?? 0}</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase">Total Revenue</p>
                <p className="text-xl font-extrabold text-brown-dark">{formatCurrencyLkr(data?.revenue)}</p>
              </div>
            </div>

            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-brown/60 uppercase">Open Disputes</p>
                <p className="text-2xl font-extrabold text-brown-dark">{data?.openDisputes ?? 0}</p>
              </div>
            </div>
          </div>

          {/* Recent Users & Recent Activities */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-panel p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-brown-dark flex items-center gap-2">
                  <Users className="w-4 h-4 text-caramel" /> Recent Users
                </h3>
                <Link to="/admin/users" className="text-xs font-bold text-caramel hover:underline inline-flex items-center gap-1">
                  All Users <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {!data?.recentUsers?.length ? (
                <p className="text-sm text-brown/60 py-6 text-center">No recent users.</p>
              ) : (
                <div className="space-y-3">
                  {data.recentUsers.map((u) => (
                    <Link
                      key={u.id}
                      to={`/admin/view-profile?userId=${u.id}&role=${u.role}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/80 border border-brown/10 hover:border-caramel/40"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={avatarFallback(u.name, 40)}
                          alt={u.name}
                          className="w-9 h-9 rounded-full object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-brown-dark truncate">{u.name}</div>
                          <div className="text-xs text-brown/60 truncate">{u.email}</div>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-cream text-brown-dark text-[11px] font-extrabold shrink-0">
                        {u.role}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-panel p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-brown-dark flex items-center gap-2">
                  <Activity className="w-4 h-4 text-caramel" /> Recent Platform Activity
                </h3>
                <Link
                  to="/admin/notifications"
                  className="text-xs font-bold text-caramel hover:underline inline-flex items-center gap-1"
                >
                  All Alerts <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {!data?.recentActivities?.length ? (
                <p className="text-sm text-brown/60 py-6 text-center">No recent activity.</p>
              ) : (
                <div className="space-y-3">
                  {data.recentActivities.map((act) => (
                    <div
                      key={act.id}
                      className="p-3 rounded-xl bg-white/80 border border-brown/10 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-xs text-brown-dark">{act.title}</span>
                        <span className="text-[11px] text-brown/55">
                          {act.createdAt || act.date ? new Date(act.createdAt || act.date || '').toLocaleDateString() : ''}
                        </span>
                      </div>
                      <p className="text-xs text-brown/70">{act.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
