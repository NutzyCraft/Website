import React, { useEffect, useState } from 'react';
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
import { ThemeToggle } from '../shared/ThemeToggle';
import { apiFetch, avatarFallback } from '../../lib/api';
import type { FreelancerMyProfileDTO, NotificationDTO, UserProfileDTO, UserRole } from '../../types/api';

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
  const [desktopCollapsed, setDesktopCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nutzycraft_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const location = useLocation();
  const { backendUser, clerkEmail } = useAuth();
  const email = backendUser?.email || clerkEmail || '';

  useEffect(() => {
    try {
      localStorage.setItem('nutzycraft_sidebar_collapsed', String(desktopCollapsed));
    } catch {
      // ignore storage errors
    }
  }, [desktopCollapsed]);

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

  const { data: notifications = [] } = useQuery<NotificationDTO[]>({
    queryKey: ['notifications'],
    queryFn: () => apiFetch<NotificationDTO[]>('/api/notifications'),
    enabled: (role === 'CLIENT' || role === 'FREELANCER') && Boolean(email),
    refetchInterval: 15_000,
    staleTime: 10_000,
  });

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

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

  const renderSidebarContent = (collapsed: boolean) => (
    <div className={`flex h-full flex-col py-6 ${collapsed ? 'px-2.5' : 'px-4'}`}>
      <div className={`mb-8 flex items-center ${collapsed ? 'justify-center' : 'justify-between px-2'}`}>
        {!collapsed && (
          <Link to="/" className="flex items-center gap-3 font-heading text-2xl font-extrabold text-fg">
            <img src="/logo.jpg" alt="Logo" className="h-11 w-11 rounded-full object-cover shrink-0" />
            <span className="truncate">NutzyCraft</span>
          </Link>
        )}
        <button
          type="button"
          onClick={() => setDesktopCollapsed((prev) => !prev)}
          className="hidden cursor-pointer rounded-xl p-2 text-fg hover:bg-surface-muted lg:inline-flex"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <Menu className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-fg-muted hover:bg-surface-muted lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <ul className="no-scrollbar flex flex-1 flex-col gap-1.5 overflow-y-auto overflow-x-hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to || location.pathname.startsWith(item.to + '/');
          const locked =
            isFreelancerLocked &&
            (item.to === '/freelancer/find-jobs' || item.to === '/freelancer/proposals');
          const showNotifBadge =
            unreadNotificationsCount > 0 &&
            (item.to === '/client/notifications' || item.to === '/freelancer/notifications');
          const badgeLabel = unreadNotificationsCount > 99 ? '99+' : String(unreadNotificationsCount);
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                title={collapsed ? (showNotifBadge ? `${item.label} (${badgeLabel})` : item.label) : undefined}
                aria-label={item.label}
                className={`relative flex items-center rounded-2xl font-heading text-base font-bold transition ${
                  collapsed ? 'mx-auto h-12 w-12 justify-center p-0' : 'gap-3.5 px-4 py-3.5'
                } ${
                  active
                    ? role === 'ADMIN'
                      ? 'bg-admin text-on-brand shadow-md'
                      : 'bg-brand text-on-brand shadow-md'
                    : 'text-fg hover:bg-surface-hover hover:text-brand'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                {showNotifBadge &&
                  (collapsed ? (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-danger-500 px-1 text-[10px] font-extrabold leading-none text-on-brand shadow-sm ring-2 ring-surface">
                      {badgeLabel}
                    </span>
                  ) : (
                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger-500 px-1.5 text-[11px] font-extrabold leading-none text-on-brand shadow-sm">
                      {badgeLabel}
                    </span>
                  ))}
                {locked &&
                  (collapsed ? (
                    <Lock
                      className={`absolute right-1.5 top-1.5 h-3 w-3 ${active ? 'text-on-brand/85' : 'text-warning-600'}`}
                    />
                  ) : (
                    <Lock className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-on-brand/80' : 'text-warning-600'}`} />
                  ))}
              </Link>
            </li>
          );
        })}
      </ul>

      <div
        className={`mt-6 flex items-center rounded-2xl bg-canvas ${
          collapsed ? 'flex-col gap-2 p-2.5' : 'gap-3 p-3.5'
        }`}
      >
        {role === 'ADMIN' && !profile?.profileImage ? (
          <div
            title={collapsed ? `${displayName} (${displaySubtitle})` : undefined}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-admin font-bold text-on-brand"
          >
            A
          </div>
        ) : (
          <img
            src={avatarSrc}
            alt={displayName}
            title={collapsed ? `${displayName} (${displaySubtitle})` : undefined}
            className="h-10 w-10 shrink-0 rounded-full object-cover"
          />
        )}
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-fg">{displayName}</div>
            <div className="truncate text-xs text-fg-muted">{displaySubtitle}</div>
          </div>
        )}
        <Link
          to="/logout"
          title="Log Out"
          aria-label="Log Out"
          className="rounded-lg p-1.5 text-fg-muted hover:bg-surface hover:text-danger-500"
        >
          <LogOut className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-app">
      {/* Desktop Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-line/70 bg-surface shadow-xs transition-[width] duration-300 ease-in-out lg:block ${
          desktopCollapsed ? 'w-20' : 'w-72'
        }`}
      >
        {renderSidebarContent(desktopCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-scrim/30" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 bg-surface shadow-xl">{renderSidebarContent(false)}</aside>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 min-w-0 transition-[margin] duration-300 ease-in-out ${
          desktopCollapsed ? 'lg:ml-20' : 'lg:ml-72'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-8">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="cursor-pointer rounded-xl border border-line bg-surface p-2.5 text-fg shadow-xs hover:bg-surface-sunken lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              {title && (
                <div>
                  <h1 className="font-heading text-3xl font-extrabold text-fg">{title}</h1>
                  {subtitle && <p className="text-base text-fg-muted">{subtitle}</p>}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {actions}
              <ThemeToggle />
            </div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
