import React, { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AppStateProvider } from "@/components/AppStateProvider";
import { SecurityScannerModal } from "@/components/SecurityScannerModal";
import { FeedPage } from "@/pages/FeedPage";
import TopicsPage from "@/pages/TopicsPage";
import TopicDetailPage from "@/pages/TopicDetailPage";
import StatsPage from "@/pages/StatsPage";
import SignalPostsPage from "@/pages/SignalPostsPage";
import SignalPostDetailPage from "@/pages/SignalPostDetailPage";
import LiveMentionsPage from "@/pages/LiveMentionsPage";
import TrendingDevelopersPage from "@/pages/TrendingDevelopersPage";
import DeveloperDetailPage from "@/pages/DeveloperDetailPage";
import FragmentationPage from "@/pages/FragmentationPage";
import RepositoryDetailPage from "@/pages/RepositoryDetailPage";
import GithubTrendingPage from "@/pages/GithubTrendingPage";
import InsightsPage from "@/pages/InsightsPage";
import SignalPage from "@/pages/SignalPage";
import AdvertisePage from "@/pages/AdvertisePage";
import TermsPage from "@/pages/TermsPage";
import PrivacyPolicyPage from "@/pages/PrivacyPolicyPage";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";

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
      </AppStateProvider>
    </BrowserRouter>
  );
}
