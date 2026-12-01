// src/routes/AppRoutes.tsx
import React, { Suspense } from "react";
import { Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import ProtectedRoute from "./ProtectedRoute";
import SignedInRoute from "./SignedInRoute";
import SectionRoute from "./SectionRoute";
import PublicOnlyRoute from "./publicOnlyRoute";
import { ProtectedAdminRoute } from "../admin/layout/AdminLayout";
import { VisitorTracker } from "../components/VisitorTracker";
import { AppLinkPrompt } from "../components/getApp/AppLinkPrompt";
import { rememberAppLinkArrival } from "../utils/getApp";

// Redirects the short share links sent by the mobile app
// (e.g. /feeds/:id) to their canonical in-app dashboard route.
// Used for users who open a shared link without the app installed.
export const ShareRedirect = ({ build }: { build: (id: string) => string }) => {
  const { id } = useParams();
  const { pathname } = useLocation();
  // Keep the shared link so a phone visitor is offered the app wherever they land.
  rememberAppLinkArrival(pathname);
  return <Navigate to={build(id ?? "")} replace />;
};

// Branded loading screen with animated logo
const PageLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50/30">
    <div className="animate-logo-pulse">
      <img
        src="/affinity-echo-logo-hd.png"
        alt="Affinity Echo"
        className="w-16 h-16 md:w-20 md:h-20 rounded-2xl shadow-xl object-contain"
      />
    </div>
    <div className="mt-4 flex items-center gap-1.5">
      <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" />
      <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce bounce-delay-150" />
      <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce bounce-delay-300" />
    </div>
  </div>
);

// --- Lazy-loaded routes ---

// Auth (only needed before login)
// Public marketing surfaces. `PublicLayout` carries the header and is used ONLY here — the
// dashboard and admin trees render their own, so the marketing nav cannot appear behind auth.
const PublicLayout = React.lazy(() =>
  import("../components/public/PublicLayout").then((m) => ({ default: m.PublicLayout })),
);
const SolutionPage = React.lazy(() =>
  import("../components/public/SolutionPage").then((m) => ({ default: m.SolutionPage })),
);

const LoginScreen = React.lazy(() =>
  import("../components/auth/LoginScreen").then((m) => ({
    default: m.LoginScreen,
  })),
);
const EventPage = React.lazy(() =>
  import("../components/events/EventPage").then((m) => ({ default: m.EventPage })),
);
const EventsShell = React.lazy(() =>
  import("../components/events/EventsShell").then((m) => ({ default: m.EventsShell })),
);
const MyEventsPage = React.lazy(() =>
  import("../components/events/MyEventsPage").then((m) => ({ default: m.MyEventsPage })),
);
const EventFormPage = React.lazy(() =>
  import("../components/events/EventFormPage").then((m) => ({ default: m.EventFormPage })),
);
const HostPage = React.lazy(() =>
  import("../components/events/HostPage").then((m) => ({ default: m.HostPage })),
);
const SetPasswordPage = React.lazy(() =>
  import("../components/auth/SetPasswordPage").then((m) => ({ default: m.SetPasswordPage })),
);
const AdminEventsPage = React.lazy(() =>
  import("../admin/pages/EventsPage").then((m) => ({ default: m.EventsPage })),
);
const GetAppPage = React.lazy(() =>
  import("../components/getApp/GetAppPage").then((m) => ({ default: m.GetAppPage })),
);
const VerifyCompany = React.lazy(() =>
  import("../components/auth/VerifyCompany").then((m) => ({
    default: m.VerifyCompany,
  }))
);
const AuthCallback = React.lazy(() =>
  import("../components/auth/AuthCallback").then((m) => ({
    default: m.AuthCallback,
  })),
);
const OTPVerificationPage = React.lazy(() =>
  import("../components/auth/OTPVerificationPage").then((m) => ({
    default: m.OTPVerificationPage,
  })),
);

// Legal / public pages
const TermsOfServicePage = React.lazy(() =>
  import("../components/legal/TermsOfServicePage").then((m) => ({
    default: m.TermsOfServicePage,
  })),
);
const PrivacyPolicyPage = React.lazy(() =>
  import("../components/legal/PrivacyPolicyPage").then((m) => ({
    default: m.PrivacyPolicyPage,
  })),
);
const FAQPage = React.lazy(() =>
  import("../components/legal/FAQPage").then((m) => ({
    default: m.FAQPage,
  })),
);
const ResetPasswordPage = React.lazy(() =>
  import("../components/auth/ResetPasswordPage").then((m) => ({
    default: m.ResetPasswordPage,
  })),
);
const ChangePasswordPage = React.lazy(() =>
  import("../components/auth/ChangePasswordPage").then((m) => ({
    default: m.ChangePasswordPage,
  })),
);

// Onboarding
const OnboardingFlow = React.lazy(() =>
  import("../components/onboarding/OnboardingFlow").then((m) => ({
    default: m.OnboardingFlow,
  })),
);

// Dashboard shell
import { DashboardLayout } from "../layout/DashboardLayout";

// Dashboard child views
const FeedsView = React.lazy(() =>
  import("../components/dashboard/Feeds/FeedsView").then((m) => ({
    default: m.FeedsView,
  })),
);
const ForumsView = React.lazy(() =>
  import("../components/dashboard/Forum/ForumsView").then((m) => ({
    default: m.ForumsView,
  })),
);
const TopicDetailPage = React.lazy(() =>
  import("../components/dashboard/Forum/TopicDetailPage").then((m) => ({
    default: m.TopicDetailPage,
  })),
);
const NooksView = React.lazy(() =>
  import("../components/dashboard/Nooks/NooksView").then((m) => ({
    default: m.NooksView,
  })),
);
const NookDetailPage = React.lazy(() =>
  import("../components/dashboard/Nooks/NookDetailPage").then((m) => ({
    default: m.NookDetailPage,
  })),
);
const MessagesView = React.lazy(() =>
  import("../components/dashboard/Message/MessagesView").then((m) => ({
    default: m.MessagesView,
  })),
);
const ProfileView = React.lazy(() =>
  import("../components/dashboard/Profile/ProfileView").then((m) => ({
    default: m.ProfileView,
  })),
);
const MentorshipView = React.lazy(() =>
  import("../components/dashboard/Mentorship/MentorshipView").then((m) => ({
    default: m.MentorshipView,
  })),
);
const FindMentorshipView = React.lazy(() =>
  import("../components/dashboard/Mentorship/FindMentorshipView").then((m) => ({
    default: m.FindMentorshipView,
  })),
);
const NotificationsView = React.lazy(() =>
  import("../components/dashboard/Notification/NotificationsView").then(
    (m) => ({ default: m.NotificationsView }),
  ),
);
const SinglePostPage = React.lazy(() =>
  import("../components/dashboard/Feeds/SinglePostPage").then((m) => ({
    default: m.SinglePostPage,
  })),
);

// Profile subpages (rarely visited)
const CommunityGuidelinesPage = React.lazy(() =>
  import("../components/dashboard/Profile/CommunityGuidelinesPage").then(
    (m) => ({ default: m.CommunityGuidelinesPage }),
  ),
);
const CrisisResourcesPage = React.lazy(() =>
  import("../components/dashboard/Profile/CrisisResourcesPage").then((m) => ({
    default: m.CrisisResourcesPage,
  })),
);
const ReportHarassmentPage = React.lazy(() =>
  import("../components/dashboard/Profile/ReportHarassmentPage").then((m) => ({
    default: m.ReportHarassmentPage,
  })),
);
const ExportDataPage = React.lazy(() =>
  import("../components/dashboard/Profile/ExportDataPage").then((m) => ({
    default: m.ExportDataPage,
  })),
);
const MyCasesPage = React.lazy(() =>
  import("../components/dashboard/Profile/MyCasesPage").then((m) => ({
    default: m.MyCasesPage,
  })),
);
const UserProfilePage = React.lazy(() =>
  import("../components/dashboard/Profile/UserProfilePage").then((m) => ({
    default: m.UserProfilePage,
  })),
);

// Admin panel
import { AdminLayout } from "../admin/layout/AdminLayout";
const AdminDashboardPage = React.lazy(() =>
  import("../admin/pages/DashboardPage").then((m) => ({
    default: m.DashboardPage,
  })),
);
const AdminUsersPage = React.lazy(() =>
  import("../admin/pages/UsersPage").then((m) => ({ default: m.UsersPage })),
);
const AdminUserDetailPage = React.lazy(() =>
  import("../admin/pages/UserDetailPage").then((m) => ({
    default: m.UserDetailPage,
  })),
);
const AdminReportsPage = React.lazy(() =>
  import("../admin/pages/ReportsPage").then((m) => ({
    default: m.ReportsPage,
  })),
);
const AdminModerationPage = React.lazy(() =>
  import("../admin/pages/ModerationPage").then((m) => ({
    default: m.ContentModerationPage,
  })),
);
const AdminCompaniesPage = React.lazy(() =>
  import("../admin/pages/CompaniesPage").then((m) => ({ default: m.CompaniesPage })),
);
const AdminForumsPage = React.lazy(() =>
  import("../admin/pages/ForumsPage").then((m) => ({ default: m.ForumsPage })),
);
const AdminNooksPage = React.lazy(() =>
  import("../admin/pages/NooksPage").then((m) => ({ default: m.NooksPage })),
);
const AdminNotificationsPage = React.lazy(() =>
  import("../admin/pages/NotificationsPage").then((m) => ({
    default: m.NotificationsPage,
  })),
);
const AdminLogsPage = React.lazy(() =>
  import("../admin/pages/LogsPage").then((m) => ({ default: m.LogsPage })),
);
const AdminProfilePage = React.lazy(() =>
  import("../admin/pages/ProfilePage").then((m) => ({
    default: m.ProfilePage,
  })),
);
const AdminSettingsPage = React.lazy(() =>
  import("../admin/pages/SettingsPage").then((m) => ({
    default: m.SettingsPage,
  })),
);
const AdminContentDetailPage = React.lazy(() =>
  import("../admin/pages/ContentDetailPage").then((m) => ({
    default: m.ContentDetailPage,
  })),
);
const AdminPermissionsPage = React.lazy(() =>
  import("../admin/pages/AdminPermissionsPage").then((m) => ({
    default: m.AdminPermissionsPage,
  })),
);
const AdminSafetyTicketsPage = React.lazy(() =>
  import("../admin/pages/SafetyTicketsPage").then((m) => ({
    default: m.SafetyTicketsPage,
  })),
);
const AdminNotificationsInboxPage = React.lazy(() =>
  import("../admin/pages/AdminNotificationsInboxPage").then((m) => ({
    default: m.AdminNotificationsInboxPage,
  })),
);
const AdminAnalyticsPage = React.lazy(() =>
  import("../admin/pages/AnalyticsPage").then((m) => ({
    default: m.AnalyticsPage,
  })),
);
const AdminContentFlagsPage = React.lazy(() =>
  import("../admin/pages/ContentFlagsPage").then((m) => ({
    default: m.ContentFlagsPage,
  })),
);
const AdminHealthPage = React.lazy(() =>
  import("../admin/pages/HealthPage").then((m) => ({
    default: m.HealthPage,
  })),
);
const AdminVisitorAnalyticsPage = React.lazy(() =>
  import("../admin/pages/VisitorAnalyticsPage").then((m) => ({
    default: m.VisitorAnalyticsPage,
  })),
);
const AdminAIReviewQueuePage = React.lazy(() =>
  import("../admin/pages/AIReviewQueuePage").then((m) => ({
    default: m.AIReviewQueuePage,
  })),
);
const AdminAIAuditPage = React.lazy(() =>
  import("../admin/pages/AIAuditPage").then((m) => ({
    default: m.AIAuditPage,
  })),
);
const AdminAIDisagreementsPage = React.lazy(() =>
  import("../admin/pages/AIDisagreementsPage").then((m) => ({
    default: m.AIDisagreementsPage,
  })),
);
const AdminAIStatsPage = React.lazy(() =>
  import("../admin/pages/AIStatsPage").then((m) => ({
    default: m.AIStatsPage,
  })),
);

const AppRoutes: React.FC = () => {
  const { isAuthenticated, hasCompletedOnboarding, isLoading, user } =
    useAuth();

  // If still loading auth state, show loader
  if (isLoading) {
    return <PageLoader />;
  }

  // Check if user is admin
  const isAdmin =
    user && (user.role === "admin" || user.role === "super_admin");

  return (
    <Suspense fallback={<PageLoader />}>
      <VisitorTracker />
      <AppLinkPrompt />
      <Routes>
        {/* PUBLIC ROUTES — ALWAYS accessible */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <PublicLayout>
                <LoginScreen />
              </PublicLayout>
            </PublicOnlyRoute>
          }
        />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/verify-company" element={<VerifyCompany />} />
        <Route path="/get-app" element={<GetAppPage />} />
        <Route path="/verify-otp" element={<OTPVerificationPage />} />
        <Route path="/verify-otp/*" element={<OTPVerificationPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route path="/terms" element={<TermsOfServicePage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/faq" element={<FAQPage />} />

        {/* SHARE DEEP LINKS — short links from the mobile app's share sheet.
            These paths are also whitelisted in the universal-link / app-link
            files so installed apps open natively; the web falls back here. */}
        <Route path="/feeds/:id" element={<ShareRedirect build={(id) => `/dashboard/feeds/post/${id}`} />} />
        <Route path="/forums/:id" element={<ShareRedirect build={(id) => `/dashboard/forums/topic/${id}`} />} />
        <Route path="/nooks/:id" element={<ShareRedirect build={(id) => `/dashboard/nooks/${id}`} />} />

        {/* EVENTS — the event page is open to everyone; the rest needs sign-in, not onboarding */}
        <Route element={<EventsShell />}>
          <Route path="/events" element={<SignedInRoute><SectionRoute section="events"><MyEventsPage /></SectionRoute></SignedInRoute>} />
          <Route path="/events/new" element={<SignedInRoute><SectionRoute section="events"><EventFormPage /></SectionRoute></SignedInRoute>} />
          <Route path="/events/manage/:eventId" element={<SignedInRoute><SectionRoute section="events"><HostPage /></SectionRoute></SignedInRoute>} />
          <Route path="/events/manage/:eventId/edit" element={<SignedInRoute><SectionRoute section="events"><EventFormPage /></SectionRoute></SignedInRoute>} />
          <Route path="/events/:slug" element={<EventPage />} />
        </Route>
        <Route path="/set-password" element={<SignedInRoute><SetPasswordPage /></SignedInRoute>} />

        {/* ONBOARDING — only for logged-in users who haven't completed it */}
        <Route
          path="/onboarding"
          element={
            isAuthenticated && !hasCompletedOnboarding ? (
              <OnboardingFlow />
            ) : (
              <Navigate
                to={isAuthenticated ? "/dashboard" : "/login"}
                replace
              />
            )
          }
        />

        {/* ADMIN PANEL — protected with role-based access */}
        <Route
          path="/admin/*"
          element={
            <ProtectedAdminRoute>
              <AdminLayout />
            </ProtectedAdminRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="users/:userId" element={<AdminUserDetailPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="safety-tickets" element={<AdminSafetyTicketsPage />} />
          <Route path="moderation" element={<AdminModerationPage />} />
          <Route path="content-flags" element={<AdminContentFlagsPage />} />
          <Route path="forums" element={<AdminForumsPage />} />
          <Route path="companies" element={<AdminCompaniesPage />} />
          <Route path="events" element={<AdminEventsPage />} />
          <Route path="nooks" element={<AdminNooksPage />} />
          <Route path="notifications" element={<AdminNotificationsPage />} />
          <Route path="logs" element={<AdminLogsPage />} />
          <Route path="profile" element={<AdminProfilePage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="content/:contentType/:contentId" element={<AdminContentDetailPage />} />
          <Route path="my-notifications" element={<AdminNotificationsInboxPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="visitor-analytics" element={<AdminVisitorAnalyticsPage />} />
          <Route path="health" element={<AdminHealthPage />} />
          <Route path="ai-moderation" element={<AdminAIStatsPage />} />
          <Route path="ai-moderation/review" element={<AdminAIReviewQueuePage />} />
          <Route path="ai-moderation/audit" element={<AdminAIAuditPage />} />
          <Route path="ai-moderation/disagreements" element={<AdminAIDisagreementsPage />} />
          <Route
            path="permissions"
            element={
              user?.role === "super_admin" ? (
                <AdminPermissionsPage />
              ) : (
                <Navigate to="/admin" replace />
              )
            }
          />
        </Route>

        {/* FULLY PROTECTED DASHBOARD */}
        <Route
          path="/dashboard/*"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="feeds" replace />} />
          <Route path="feeds" element={<FeedsView />} />
          <Route path="feeds/post/:postId" element={<SinglePostPage />} />
          <Route path="forums" element={<ForumsView />} />
          <Route path="forums/topic/:topicId" element={<TopicDetailPage />} />
          <Route path="nooks" element={<SectionRoute section="nooks"><NooksView /></SectionRoute>} />
          <Route path="nooks/:nookId" element={<SectionRoute section="nooks"><NookDetailPage /></SectionRoute>} />
          <Route path="messages" element={<MessagesView />} />
          <Route path="mentorship" element={<SectionRoute section="mentorship"><MentorshipView /></SectionRoute>} />
          <Route path="find-mentorship" element={<SectionRoute section="mentorship"><FindMentorshipView /></SectionRoute>} />
          <Route
            path="mentorship-chat"
            element={<Navigate to="messages" replace />}
          />
          <Route path="profile" element={<ProfileView />} />
          <Route path="profile/:userId" element={<UserProfilePage />} />
          <Route path="notifications" element={<NotificationsView />} />
          <Route path="my-cases" element={<MyCasesPage />} />
          <Route path="my-cases/:caseId" element={<MyCasesPage />} />
        </Route>

        {/* PROFILE SUBPAGES — standalone protected pages */}
        <Route
          path="/community-guidelines"
          element={
            <ProtectedRoute>
              <CommunityGuidelinesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/crisis-resources"
          element={
            <ProtectedRoute>
              <CrisisResourcesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report-harassment"
          element={
            <ProtectedRoute>
              <ReportHarassmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/export-data"
          element={
            <ProtectedRoute>
              <ExportDataPage />
            </ProtectedRoute>
          }
        />

        {/* Solution marketing pages — one component, six slugs (see solutionsContent.ts). */}
        <Route
          path="/:slug"
          element={
            <PublicLayout>
              <SolutionPage />
            </PublicLayout>
          }
        />

        {/* ROOT — a signed-out visitor now LANDS here instead of being bounced to /login: the
            login screen already carries the hero and feature grid, so it is the landing page.
            Authenticated routing is unchanged. */}
        <Route
          path="/"
          element={
            isAuthenticated ? (
              <Navigate
                to={isAdmin ? "/admin" : hasCompletedOnboarding ? "/dashboard" : "/onboarding"}
                replace
              />
            ) : (
              <PublicLayout>
                <LoginScreen />
              </PublicLayout>
            )
          }
        />

        {/* CATCH ALL - redirect to root which will handle the redirect properly */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
