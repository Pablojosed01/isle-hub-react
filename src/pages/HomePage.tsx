import Navbar            from "@/components/layout/Navbar";
import Footer            from "@/components/layout/Footer";
import Hero              from "@/components/home/Hero";
import StatsBar          from "@/components/home/StatsBar";
import Features          from "@/components/home/Features";
import CommunityStats    from "@/components/home/CommunityStats";
import NewsSection       from "@/components/home/NewsSection";
import ActivityFeed      from "@/components/home/ActivityFeed";
import LiveActivity      from "@/components/home/LiveActivity";
import MarketplaceTeaser from "@/components/home/MarketplaceTeaser";
import PatreonTiers      from "@/components/home/PatreonTiers";
import DiscordBand       from "@/components/home/DiscordBand";

export default function HomePage() {
  if (typeof document !== "undefined") document.title = "The Pit — The Isle Unofficial Server";
  return (
    <div className="min-h-screen text-isle-text1" style={{ background: "var(--surface-1)" }}>
      <div className="grain-overlay" />
      <Navbar />

      <main>
        <Hero />
        <StatsBar />
        <Features />
        <CommunityStats />
        <NewsSection />
        <ActivityFeed />
        <LiveActivity />
        <MarketplaceTeaser />
        <PatreonTiers />
        <DiscordBand />
      </main>

      <Footer />
    </div>
  );
}
