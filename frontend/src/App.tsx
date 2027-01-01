import React, { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AppStateProvider } from "@/components/AppStateProvider";
import { FeedPage } from "@/pages/FeedPage";

const TopicsPage = lazy(() => import("@/pages/TopicsPage"));
const TopicDetailPage = lazy(() => import("@/pages/TopicDetailPage"));
const StatsPage = lazy(() => import("@/pages/StatsPage"));
const SignalPostsPage = lazy(() => import("@/pages/SignalPostsPage"));
const SignalPostDetailPage = lazy(() => import("@/pages/SignalPostDetailPage"));
const LiveMentionsPage = lazy(() => import("@/pages/LiveMentionsPage"));
const TrendingDevelopersPage = lazy(() => import("@/pages/TrendingDevelopersPage"));
const DeveloperDetailPage = lazy(() => import("@/pages/DeveloperDetailPage"));
const FragmentationPage = lazy(() => import("@/pages/FragmentationPage"));
const RepositoryDetailPage = lazy(() => import("@/pages/RepositoryDetailPage"));
const GithubTrendingPage = lazy(() => import("@/pages/GithubTrendingPage"));
const InsightsPage = lazy(() => import("@/pages/InsightsPage"));
const SignalPage = lazy(() => import("@/pages/SignalPage"));
const AdvertisePage = lazy(() => import("@/pages/AdvertisePage"));
const TermsPage = lazy(() => import("@/pages/TermsPage"));
const PrivacyPolicyPage = lazy(() => import("@/pages/PrivacyPolicyPage"));
const LoginPage = lazy(() => import("@/pages/LoginPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));
const SecurityScannerModal = lazy(() =>
  import("@/components/SecurityScannerModal").then((m) => ({
    default: m.SecurityScannerModal,
  }))
);

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="grid min-h-screen place-items-center"
    >
      <span className="border-primary/25 border-t-primary size-6 animate-spin rounded-full border-2" />
      <span className="sr-only">Loading page...</span>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <AppStateProvider>
        <ScrollToTop />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<FeedPage tier="daily" />} />
            <Route path="/weekly" element={<FeedPage tier="weekly" />} />
            <Route path="/monthly" element={<FeedPage tier="monthly" />} />
            <Route path="/yearly" element={<FeedPage tier="yearly" />} />
            <Route path="/topics" element={<TopicsPage />} />
            <Route path="/topics/:slug" element={<TopicDetailPage />} />
            <Route path="/github-trending-repositories" element={<GithubTrendingPage />} />
            <Route path="/live-mentions" element={<LiveMentionsPage />} />
            <Route path="/trending/developers" element={<TrendingDevelopersPage />} />
            <Route path="/developers/:id" element={<DeveloperDetailPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route
              path="/insights/fragmentation/:year/:month"
              element={<FragmentationPage />}
            />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/repositories/:id" element={<RepositoryDetailPage />} />
            <Route path="/signal" element={<SignalPage />} />
            <Route path="/signal/posts" element={<SignalPostsPage />} />
            <Route path="/signal/posts/:slug" element={<SignalPostDetailPage />} />
            <Route path="/advertise" element={<AdvertisePage />} />
            <Route path="/tos" element={<TermsPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <SecurityScannerModal />
        </Suspense>
      </AppStateProvider>
    </BrowserRouter>
  );
}
