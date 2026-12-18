import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Briefcase,
  FileText,
  Headset,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  User as UserIcon,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch, avatarFallback } from '../../lib/api';
import type { FreelancerMyProfileDTO, UserProfileDTO, UserRole } from '../../types/api';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CLIENT_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/client/dashboard', icon: LayoutDashboard },
  { label: 'My Profile', to: '/client/profile', icon: UserIcon },
  { label: 'Post a Job', to: '/client/post-job', icon: PlusCircle },
  { label: 'My Jobs', to: '/client/jobs', icon: Briefcase },
  { label: 'Find Freelancers', to: '/client/find-freelancer', icon: Users },
  { label: 'Messages', to: '/client/messages', icon: MessageSquare },
  { label: 'Notifications', to: '/client/notifications', icon: Bell },
  { label: 'Settings', to: '/client/settings', icon: Settings },
  { label: 'Support', to: '/client/support', icon: Headset },
];

const FREELANCER_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/freelancer/dashboard', icon: LayoutDashboard },
  { label: 'My Profile', to: '/freelancer/my-profile', icon: UserIcon },
  { label: 'Browse Jobs', to: '/freelancer/find-jobs', icon: Briefcase },
  { label: 'My Proposals', to: '/freelancer/proposals', icon: FileText },
  { label: 'Messages', to: '/freelancer/messages', icon: MessageSquare },
  { label: 'Earnings', to: '/freelancer/earnings', icon: Wallet },
  { label: 'Notifications', to: '/freelancer/notifications', icon: Bell },
  { label: 'Settings', to: '/freelancer/settings', icon: Settings },
  { label: 'Support', to: '/freelancer/support', icon: Headset },
];

const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'KYC Verification', to: '/admin/kyc', icon: ShieldCheck },
  { label: 'Deleted Users', to: '/admin/deleted-users', icon: Trash2 },
  { label: 'Job Tracking', to: '/admin/jobs', icon: Briefcase },
  { label: 'Finance', to: '/admin/finance', icon: TrendingUp },
  { label: 'Disputes', to: '/admin/disputes', icon: ShieldAlert },
  { label: 'Support Messages', to: '/admin/support', icon: Headset },
  { label: 'Notifications', to: '/admin/notifications', icon: Bell },
  { label: 'Settings', to: '/admin/settings', icon: SlidersHorizontal },
];

export function DashboardLayout({
  role,
  title,
  subtitle,
  actions,
  children,
}: {
  role: UserRole;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { backendUser, clerkEmail } = useAuth();
  const email = backendUser?.email || clerkEmail || '';

  const { data: profile } = useQuery({
    queryKey: ['user-profile', email],
    queryFn: () => apiFetch<UserProfileDTO>(`/api/users/profile?email=${encodeURIComponent(email)}`),
    enabled: Boolean(email),
    staleTime: 60_000,
  });

  const { data: freelancerProfile } = useQuery<FreelancerMyProfileDTO>({
    queryKey: ['freelancer', 'me'],
    queryFn: () => apiFetch<FreelancerMyProfileDTO>('/api/freelancers/me'),
    enabled: role === 'FREELANCER' && Boolean(email),
    staleTime: 60_000,
  });

  const isFreelancerLocked =
    role === 'FREELANCER' &&
    freelancerProfile !== undefined &&
    !(freelancerProfile.kycVerified || freelancerProfile.kycStatus === 'APPROVED');

  const navItems = role === 'ADMIN' ? ADMIN_NAV : role === 'FREELANCER' ? FREELANCER_NAV : CLIENT_NAV;
  const displayName = profile?.fullName || backendUser?.fullName || (role === 'ADMIN' ? 'Super Admin' : 'User');
  const displaySubtitle =
    role === 'ADMIN'
      ? 'System OP'
      : profile?.companyName && profile.companyName !== 'Freelancer Inc'
        ? profile.companyName
        : role === 'FREELANCER'
          ? 'Freelancer'
          : 'Client';
  const avatarSrc = profile?.profileImage || avatarFallback(displayName);

  const sidebarContent = (
    <div className="flex h-full flex-col px-4 py-6">
      <div className="mb-8 flex items-center justify-between px-2">
        <Link to="/" className="flex items-center gap-3 font-heading text-2xl font-extrabold text-text-main">
          <img src="/logo.jpg" alt="Logo" className="h-11 w-11 rounded-full object-cover" />
          <span>NutzyCraft</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-text-muted hover:bg-stone-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <ul className="flex flex-1 flex-col gap-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to || location.pathname.startsWith(item.to + '/');
          const locked =
            isFreelancerLocked &&
            (item.to === '/freelancer/find-jobs' || item.to === '/freelancer/proposals');
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3.5 rounded-2xl px-4 py-3.5 font-heading text-base font-bold transition ${
                  active
                    ? role === 'ADMIN'
                      ? 'bg-admin text-white shadow-md'
                      : 'bg-primary text-white shadow-md'
                    : 'text-text-main hover:bg-[#FFF5F2] hover:text-primary'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {locked && <Lock className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-white/80' : 'text-amber-600'}`} />}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex items-center gap-3 rounded-2xl bg-[#F9F7F5] p-3.5">
        {role === 'ADMIN' && !profile?.profileImage ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-admin font-bold text-white">
            A
          </div>
        ) : (
          <img src={avatarSrc} alt={displayName} className="h-10 w-10 shrink-0 rounded-full object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold text-text-main">{displayName}</div>
          <div className="truncate text-xs text-text-muted">{displaySubtitle}</div>
        </div>
        <Link to="/logout" title="Log Out" className="rounded-lg p-1.5 text-text-muted hover:bg-white hover:text-red-500">
          <LogOut className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-bg-dashboard">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-stone-200/70 bg-white shadow-xs lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/30" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 bg-white shadow-xl">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:ml-72 min-w-0">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-8">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-stone-200 bg-white p-2.5 text-text-main shadow-xs lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              {title && (
                <div>
                  <h1 className="font-heading text-3xl font-extrabold text-text-main">{title}</h1>
                  {subtitle && <p className="text-base text-text-muted">{subtitle}</p>}
                </div>
              )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
