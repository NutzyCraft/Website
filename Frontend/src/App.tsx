import { Route, Routes } from 'react-router-dom';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { LegacyRedirect } from '@/routes/LegacyRedirect';
import { NotFoundPage } from '@/pages/NotFoundPage';

// Public Pages
import { HomePage } from '@/pages/public/HomePage';
import { AboutPage } from '@/pages/public/AboutPage';
import { ServicesPage } from '@/pages/public/ServicesPage';
import { PortfolioPage } from '@/pages/public/PortfolioPage';
import { HowItWorksPage } from '@/pages/public/HowItWorksPage';
import { PricingPage } from '@/pages/public/PricingPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { LegalPage } from '@/pages/public/LegalPage';
import { ComingSoonPage } from '@/pages/public/ComingSoonPage';

// Auth Pages
import { LoginPortalPage } from '@/pages/auth/LoginPortalPage';
import { RoleLoginPage } from '@/pages/auth/RoleLoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { PostAuthPage } from '@/pages/auth/PostAuthPage';
import { PostSignupPage } from '@/pages/auth/PostSignupPage';
import { LogoutPage } from '@/pages/auth/LogoutPage';

// Client Pages
import { ClientDashboardPage } from '@/pages/client/ClientDashboardPage';
import { ClientMyProfilePage } from '@/pages/client/ClientMyProfilePage';
import { PostJobPage } from '@/pages/client/PostJobPage';
import { ClientMyJobsPage } from '@/pages/client/ClientMyJobsPage';
import { ClientJobProposalsPage } from '@/pages/client/ClientJobProposalsPage';
import { FindFreelancerPage } from '@/pages/client/FindFreelancerPage';
import { ClientViewFreelancerPage } from '@/pages/client/ClientViewFreelancerPage';
import { ClientTrackJobPage } from '@/pages/client/ClientTrackJobPage';
import { ClientMessagesPage } from '@/pages/client/ClientMessagesPage';
import { ClientNotificationsPage } from '@/pages/client/ClientNotificationsPage';
import { ClientSettingsPage } from '@/pages/client/ClientSettingsPage';
import { ClientSupportPage } from '@/pages/client/ClientSupportPage';
import { PaymentPage } from '@/pages/client/PaymentPage';

// Freelancer Pages
import { FreelancerDashboardPage } from '@/pages/freelancer/FreelancerDashboardPage';
import { FreelancerMyProfilePage } from '@/pages/freelancer/FreelancerMyProfilePage';
import { PublicFreelancerProfilePage } from '@/pages/freelancer/PublicFreelancerProfilePage';
import { FindJobsPage } from '@/pages/freelancer/FindJobsPage';
import { FreelancerApplyPage } from '@/pages/freelancer/FreelancerApplyPage';
import { MyProposalsPage } from '@/pages/freelancer/MyProposalsPage';
import { FreelancerViewProposalPage } from '@/pages/freelancer/FreelancerViewProposalPage';
import { FreelancerViewClientPage } from '@/pages/freelancer/FreelancerViewClientPage';
import { FreelancerTrackJobPage } from '@/pages/freelancer/FreelancerTrackJobPage';
import { FreelancerMessagesPage } from '@/pages/freelancer/FreelancerMessagesPage';
import { EarningsPage } from '@/pages/freelancer/EarningsPage';
import { FreelancerNotificationsPage } from '@/pages/freelancer/FreelancerNotificationsPage';
import { FreelancerSettingsPage } from '@/pages/freelancer/FreelancerSettingsPage';
import { FreelancerSupportPage } from '@/pages/freelancer/FreelancerSupportPage';
import { VerifyIdentityPage } from '@/pages/freelancer/VerifyIdentityPage';

// Admin Pages
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminKycPage } from '@/pages/admin/AdminKycPage';
import { AdminDeletedUsersPage } from '@/pages/admin/AdminDeletedUsersPage';
import { AdminJobsPage } from '@/pages/admin/AdminJobsPage';
import { AdminTrackJobPage } from '@/pages/admin/AdminTrackJobPage';
import { AdminViewProfilePage } from '@/pages/admin/AdminViewProfilePage';
import { AdminFinancePage } from '@/pages/admin/AdminFinancePage';
import { AdminDisputesPage } from '@/pages/admin/AdminDisputesPage';
import { AdminSupportPage } from '@/pages/admin/AdminSupportPage';
import { AdminNotificationsPage } from '@/pages/admin/AdminNotificationsPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';

export function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/portfolio" element={<PortfolioPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/legal" element={<LegalPage />} />
      <Route path="/coming-soon" element={<ComingSoonPage />} />
      <Route path="/freelancer/profile" element={<PublicFreelancerProfilePage />} />
      <Route path="/freelancer/profile/:id" element={<PublicFreelancerProfilePage />} />

      {/* Auth Routes */}
      <Route path="/login" element={<LoginPortalPage />} />
      <Route path="/login/freelancer/*" element={<RoleLoginPage portal="freelancer" />} />
      <Route path="/login/client/*" element={<RoleLoginPage portal="client" />} />
      <Route path="/login/admin/*" element={<RoleLoginPage portal="client" />} />
      <Route path="/register/*" element={<RegisterPage />} />
      <Route path="/post-auth" element={<PostAuthPage />} />
      <Route path="/post-signup" element={<PostSignupPage />} />
      <Route path="/logout" element={<LogoutPage />} />

      {/* Client Routes */}
      <Route
        path="/client/dashboard"
        element={
          <RoleGuard requiredRole="CLIENT">
            <ClientDashboardPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/profile"
        element={
          <RoleGuard requiredRole="CLIENT">
            <ClientMyProfilePage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/post-job"
        element={
          <RoleGuard requiredRole="CLIENT">
            <PostJobPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/jobs"
        element={
          <RoleGuard requiredRole="CLIENT">
            <ClientMyJobsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/jobs/proposals"
        element={
          <RoleGuard requiredRole="CLIENT">
            <ClientJobProposalsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/find-freelancer"
        element={
          <RoleGuard requiredRole="CLIENT">
            <FindFreelancerPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/view-freelancer"
        element={
          <RoleGuard requiredRole="CLIENT">
            <ClientViewFreelancerPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/track-job"
        element={
          <RoleGuard requiredRole="CLIENT">
            <ClientTrackJobPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/messages"
        element={
          <RoleGuard requiredRole="CLIENT">
            <ClientMessagesPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/notifications"
        element={
          <RoleGuard requiredRole="CLIENT">
            <ClientNotificationsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/settings"
        element={
          <RoleGuard requiredRole="CLIENT">
            <ClientSettingsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/support"
        element={
          <RoleGuard requiredRole="CLIENT">
            <ClientSupportPage />
          </RoleGuard>
        }
      />
      <Route
        path="/client/payment"
        element={
          <RoleGuard requiredRole="CLIENT">
            <PaymentPage />
          </RoleGuard>
        }
      />

      {/* Freelancer Routes */}
      <Route
        path="/freelancer/dashboard"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerDashboardPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/my-profile"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerMyProfilePage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/find-jobs"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FindJobsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/apply"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerApplyPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/proposals"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <MyProposalsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/proposals/:id"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerViewProposalPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/view-proposal"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerViewProposalPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/view-client"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerViewClientPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/track-job"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerTrackJobPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/messages"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerMessagesPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/earnings"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <EarningsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/notifications"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerNotificationsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/settings"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerSettingsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/support"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <FreelancerSupportPage />
          </RoleGuard>
        }
      />
      <Route
        path="/freelancer/verify-identity"
        element={
          <RoleGuard requiredRole="FREELANCER">
            <VerifyIdentityPage />
          </RoleGuard>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminDashboardPage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/users"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminUsersPage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/kyc"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminKycPage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/deleted-users"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminDeletedUsersPage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/jobs"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminJobsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/track-job"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminTrackJobPage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/view-profile"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminViewProfilePage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/finance"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminFinancePage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/disputes"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminDisputesPage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/support"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminSupportPage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/notifications"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminNotificationsPage />
          </RoleGuard>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <RoleGuard requiredRole="ADMIN">
            <AdminSettingsPage />
          </RoleGuard>
        }
      />

      {/* Legacy *.html & Old Clean URL Redirects (preserving query params & hash) */}
      <Route path="/index.html" element={<LegacyRedirect to="/" />} />
      <Route path="/about.html" element={<LegacyRedirect to="/about" />} />
      <Route path="/services.html" element={<LegacyRedirect to="/services" />} />
      <Route path="/portfolio.html" element={<LegacyRedirect to="/portfolio" />} />
      <Route path="/how-it-works.html" element={<LegacyRedirect to="/how-it-works" />} />
      <Route path="/pricing.html" element={<LegacyRedirect to="/pricing" />} />
      <Route path="/contact.html" element={<LegacyRedirect to="/contact" />} />
      <Route path="/legal.html" element={<LegacyRedirect to="/legal" />} />
      <Route path="/comingsoon.html" element={<LegacyRedirect to="/coming-soon" />} />

      <Route path="/login.html" element={<LegacyRedirect to="/login" />} />
      <Route path="/login-freelancer.html" element={<LegacyRedirect to="/login/freelancer" />} />
      <Route path="/login-client.html" element={<LegacyRedirect to="/login/client" />} />
      <Route path="/login-admin.html" element={<LegacyRedirect to="/login/admin" />} />
      <Route path="/register.html" element={<LegacyRedirect to="/register" />} />
      <Route path="/post-auth.html" element={<LegacyRedirect to="/post-auth" />} />
      <Route path="/post-signup.html" element={<LegacyRedirect to="/post-signup" />} />
      <Route path="/logout.html" element={<LegacyRedirect to="/logout" />} />

      <Route path="/client-dashboard.html" element={<LegacyRedirect to="/client/dashboard" />} />
      <Route path="/client-dashboard" element={<LegacyRedirect to="/client/dashboard" />} />
      <Route path="/client-my-profile.html" element={<LegacyRedirect to="/client/profile" />} />
      <Route path="/post-job.html" element={<LegacyRedirect to="/client/post-job" />} />
      <Route path="/post-job" element={<LegacyRedirect to="/client/post-job" />} />
      <Route path="/client-my-jobs.html" element={<LegacyRedirect to="/client/jobs" />} />
      <Route path="/client-job-proposals.html" element={<LegacyRedirect to="/client/jobs/proposals" />} />
      <Route path="/find-freelancer.html" element={<LegacyRedirect to="/client/find-freelancer" />} />
      <Route path="/client-view-freelancer.html" element={<LegacyRedirect to="/client/view-freelancer" />} />
      <Route path="/client-track-job.html" element={<LegacyRedirect to="/client/track-job" />} />
      <Route path="/client/jobs/track" element={<LegacyRedirect to="/client/track-job" />} />
      <Route path="/client-messages.html" element={<LegacyRedirect to="/client/messages" />} />
      <Route path="/client-notifications.html" element={<LegacyRedirect to="/client/notifications" />} />
      <Route path="/client-settings.html" element={<LegacyRedirect to="/client/settings" />} />
      <Route path="/client-support.html" element={<LegacyRedirect to="/client/support" />} />
      <Route path="/payment.html" element={<LegacyRedirect to="/client/payment" />} />
      <Route path="/payment" element={<LegacyRedirect to="/client/payment" />} />
      <Route path="/client/my-jobs" element={<LegacyRedirect to="/client/jobs" />} />

      <Route path="/freelancer-dashboard.html" element={<LegacyRedirect to="/freelancer/dashboard" />} />
      <Route path="/freelancer-dashboard" element={<LegacyRedirect to="/freelancer/dashboard" />} />
      <Route path="/freelancer-my-profile.html" element={<LegacyRedirect to="/freelancer/my-profile" />} />
      <Route path="/freelancer-profile.html" element={<LegacyRedirect to="/freelancer/profile" />} />
      <Route path="/find-jobs.html" element={<LegacyRedirect to="/freelancer/find-jobs" />} />
      <Route path="/freelancer-apply.html" element={<LegacyRedirect to="/freelancer/apply" />} />
      <Route path="/my-proposals.html" element={<LegacyRedirect to="/freelancer/proposals" />} />
      <Route path="/freelancer-view-proposal.html" element={<LegacyRedirect to="/freelancer/view-proposal" />} />
      <Route path="/freelancer-view-client.html" element={<LegacyRedirect to="/freelancer/view-client" />} />
      <Route path="/freelancer-track-job.html" element={<LegacyRedirect to="/freelancer/track-job" />} />
      <Route path="/messages.html" element={<LegacyRedirect to="/freelancer/messages" />} />
      <Route path="/messages" element={<LegacyRedirect to="/freelancer/messages" />} />
      <Route path="/earnings.html" element={<LegacyRedirect to="/freelancer/earnings" />} />
      <Route path="/notifications.html" element={<LegacyRedirect to="/freelancer/notifications" />} />
      <Route path="/settings.html" element={<LegacyRedirect to="/freelancer/settings" />} />
      <Route path="/freelancer-support.html" element={<LegacyRedirect to="/freelancer/support" />} />
      <Route path="/verify-identity.html" element={<LegacyRedirect to="/freelancer/verify-identity" />} />

      <Route path="/admin-dashboard.html" element={<LegacyRedirect to="/admin/dashboard" />} />
      <Route path="/admin-dashboard" element={<LegacyRedirect to="/admin/dashboard" />} />
      <Route path="/admin-users.html" element={<LegacyRedirect to="/admin/users" />} />
      <Route path="/admin-deleted-users.html" element={<LegacyRedirect to="/admin/deleted-users" />} />
      <Route path="/admin-jobs.html" element={<LegacyRedirect to="/admin/jobs" />} />
      <Route path="/admin-track-job.html" element={<LegacyRedirect to="/admin/track-job" />} />
      <Route path="/admin-view-profile.html" element={<LegacyRedirect to="/admin/view-profile" />} />
      <Route path="/admin-finance.html" element={<LegacyRedirect to="/admin/finance" />} />
      <Route path="/admin-disputes.html" element={<LegacyRedirect to="/admin/disputes" />} />
      <Route path="/admin-support.html" element={<LegacyRedirect to="/admin/support" />} />
      <Route path="/admin-notifications.html" element={<LegacyRedirect to="/admin/notifications" />} />
      <Route path="/admin-settings.html" element={<LegacyRedirect to="/admin/settings" />} />

      {/* Catch-all 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
