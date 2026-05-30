import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "sonner";
import ErrorBoundary from "@/components/ErrorBoundary";
import OnboardingModal from "@/components/onboarding/OnboardingModal";
import AuthProvider from "@/providers/AuthProvider";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import PageLoader from "@/components/ui/PageLoader";

const HomePage         = lazy(() => import("@/pages/HomePage"));
const LoginPage        = lazy(() => import("@/pages/LoginPage"));
const AuthCallback     = lazy(() => import("@/pages/AuthCallback"));
const DashboardPage    = lazy(() => import("@/pages/DashboardPage"));
const FragmentsPage    = lazy(() => import("@/pages/FragmentsPage"));
const MarketplacePage  = lazy(() => import("@/pages/MarketplacePage"));
const StoragePage      = lazy(() => import("@/pages/StoragePage"));
const TrackerPage      = lazy(() => import("@/pages/TrackerPage"));
const FriendsPage      = lazy(() => import("@/pages/FriendsPage"));
const PatreonPage      = lazy(() => import("@/pages/PatreonPage"));
const AdminPage        = lazy(() => import("@/pages/AdminPage"));
const ProfilePage      = lazy(() => import("@/pages/ProfilePage"));
const SearchPage       = lazy(() => import("@/pages/SearchPage"));
const SettingsPage     = lazy(() => import("@/pages/SettingsPage"));
const LeaderboardPage  = lazy(() => import("@/pages/LeaderboardPage"));
const PacksPage        = lazy(() => import("@/pages/PacksPage"));
const PackProfilePage  = lazy(() => import("@/pages/PackProfilePage"));
const QuestsPage       = lazy(() => import("@/pages/QuestsPage"));
const SkinDesignerPage = lazy(() => import("@/pages/SkinDesignerPage"));
const NewsPage         = lazy(() => import("@/pages/NewsPage"));
const PrivacyPage      = lazy(() => import("@/pages/PrivacyPage"));
const TermsPage        = lazy(() => import("@/pages/TermsPage"));
const EncyclopediaPage = lazy(() => import("@/pages/EncyclopediaPage"));
const ShopPage         = lazy(() => import("@/pages/ShopPage"));
const LiveTrackerPage  = lazy(() => import("@/pages/LiveTrackerPage"));
const GamesPage        = lazy(() => import("@/pages/GamesPage"));
const DinoShopPage     = lazy(() => import("@/pages/DinoShopPage"));
const TeleportPage     = lazy(() => import("@/pages/TeleportPage"));
const CratesPage       = lazy(() => import("@/pages/CratesPage"));
const EventsPage       = lazy(() => import("@/pages/EventsPage"));
const PollsPage        = lazy(() => import("@/pages/PollsPage"));
const RecruitmentPage  = lazy(() => import("@/pages/RecruitmentPage"));
const GuidePage        = lazy(() => import("@/pages/GuidePage"));
const NotFound         = lazy(() => import("@/pages/NotFound"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <AuthProvider>
          <Toaster
            position="bottom-right"
            theme="dark"
            toastOptions={{
              style: {
                background: "#161616",
                border: "1px solid rgba(212,82,10,0.2)",
                color: "#fff",
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: "0.75rem",
                letterSpacing: "1px",
              },
            }}
          />

          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public */}
              <Route path="/"              element={<HomePage />} />
              <Route path="/login"         element={<LoginPage />} />
              <Route path="/auth/callback" element={<AuthCallback />} />

              {/* Public — no auth required */}
              <Route path="/profile/:username" element={<ProfilePage />} />
              <Route path="/news"              element={<NewsPage />} />
              <Route path="/encyclopedia"      element={<EncyclopediaPage />} />
              <Route path="/privacy"           element={<PrivacyPage />} />
              <Route path="/terms"             element={<TermsPage />} />

              {/* Protected — any user */}
              <Route path="/dashboard"         element={<ProtectedRoute><OnboardingModal /><DashboardPage /></ProtectedRoute>} />
              <Route path="/fragments"         element={<ProtectedRoute><FragmentsPage /></ProtectedRoute>} />
              <Route path="/marketplace"       element={<ProtectedRoute><MarketplacePage /></ProtectedRoute>} />
              <Route path="/storage"           element={<ProtectedRoute><StoragePage /></ProtectedRoute>} />
              <Route path="/tracker"           element={<ProtectedRoute><TrackerPage /></ProtectedRoute>} />
              <Route path="/friends"           element={<ProtectedRoute><FriendsPage /></ProtectedRoute>} />
              <Route path="/patreon"           element={<ProtectedRoute><PatreonPage /></ProtectedRoute>} />
              <Route path="/search"            element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />
              <Route path="/settings"          element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
              <Route path="/settings/accounts" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
              <Route path="/settings/privacy"  element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
              <Route path="/leaderboard"       element={<ProtectedRoute><LeaderboardPage /></ProtectedRoute>} />
              <Route path="/packs"             element={<ProtectedRoute><PacksPage /></ProtectedRoute>} />
              <Route path="/packs/:packId"    element={<ProtectedRoute><PackProfilePage /></ProtectedRoute>} />
              <Route path="/quests"            element={<ProtectedRoute><QuestsPage /></ProtectedRoute>} />
              <Route path="/skin-designer"     element={<ProtectedRoute><SkinDesignerPage /></ProtectedRoute>} />
              <Route path="/shop"              element={<ProtectedRoute><ShopPage /></ProtectedRoute>} />
              <Route path="/live-tracker"     element={<ProtectedRoute><LiveTrackerPage /></ProtectedRoute>} />
              <Route path="/games"            element={<ProtectedRoute><GamesPage /></ProtectedRoute>} />
              <Route path="/dino-shop"        element={<ProtectedRoute><DinoShopPage /></ProtectedRoute>} />
              <Route path="/teleport"         element={<ProtectedRoute><TeleportPage /></ProtectedRoute>} />
              <Route path="/crates"           element={<ProtectedRoute><CratesPage /></ProtectedRoute>} />
              <Route path="/events"           element={<EventsPage />} />
              <Route path="/polls"            element={<PollsPage />} />
              <Route path="/recruitment"      element={<RecruitmentPage />} />

              {/* Protected — admin / moderator */}
              <Route path="/admin" element={<ProtectedRoute requiredRole="moderator"><AdminPage /></ProtectedRoute>} />
              <Route path="/guide" element={<ProtectedRoute requiredRole="moderator"><GuidePage /></ProtectedRoute>} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
