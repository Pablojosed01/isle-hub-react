import { useState, useEffect } from "react";
import {
  ShoppingBag, MapPin, Users, ChevronRight, Gift, Flame,
  Archive, Star, X, Plus, Loader2, Zap,
  CheckCircle2, Circle, Award, ArrowUpRight, ArrowDownRight, Activity,
} from "lucide-react";
import { AreaChart, Area, Tooltip, ResponsiveContainer, YAxis, XAxis } from "recharts";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import { useAuthStore } from "@/stores/authStore";
import { FragmentIcon } from "@/components/svg/DinoSVGs";
import {
  dailyApi, marketplaceApi, profileApi, questsApi, fragmentsApi, newsApi, api,
  type MyListing, type Quest, type FragmentTx, type NewsArticle,
} from "@/lib/api";
import { useTrackerSocket } from "@/hooks/useTrackerSocket";
import LoginGiftsModal from "@/components/daily/LoginGiftsModal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { cn } from "@/lib/utils";

const TIER_NEXT: Record<string, { next: string; color: string; pct: number }> = {
  none:          { next: "Lone Survivor",  color: "#4ade80", pct: 0   },
  lone_survivor: { next: "Pack Hunter",    color: "#fb923c", pct: 33  },
  pack_hunter:   { next: "Alpha",          color: "#f43f5e", pct: 55  },
  alpha:         { next: "One Above All",  color: "#ffd700", pct: 77  },
  one_above_all: { next: "Max",            color: "#ffd700", pct: 100 },
};

const RARITY_COLOR: Record<string, string> = {
  common: "#aaaaaa", rare: "#00e5ff", legendary: "#ffd700",
};

const QUEST_RARITY_COLOR: Record<string, string> = {
  common:    "#aaaaaa",
  uncommon:  "#5aaa30",
  rare:      "#00e5ff",
  legendary: "#ffd700",
};

const QUICK_ACTIONS = [
  { icon: ShoppingBag, label: "Marketplace", sub: "Buy & sell dinos",  to: "/marketplace", color: "#d4520a", glow: "rgba(212,82,10,0.18)" },
  { icon: Archive,     label: "Storage",     sub: "Your collection",   to: "/storage",     color: "#00e5ff", glow: "rgba(0,229,255,0.12)" },
  { icon: MapPin,      label: "Live Tracker",sub: "Who's online",      to: "/tracker",     color: "#5aaa30", glow: "rgba(90,170,48,0.12)" },
  { icon: Users,       label: "Friends",     sub: "Your squad",        to: "/friends",     color: "#ffd700", glow: "rgba(255,215,0,0.12)" },
];

export default function DashboardPage() {
  const { user, adjustFragments } = useAuthStore();
  const tierInfo = TIER_NEXT[user?.patreon_tier ?? "none"];
  const { state: server } = useTrackerSocket();

  const [showGifts,      setShowGifts]      = useState(false);
  const [claimed,        setClaimed]        = useState(false);
  const [streak,         setStreak]         = useState(0);
  const [totalSales,     setTotalSales]     = useState<number | null>(null);
  const [activeListings, setActiveListings] = useState<number | null>(null);
  const [statsLoading,   setStatsLoading]   = useState(true);
  const [myListings,      setMyListings]      = useState<MyListing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [cancellingId,    setCancellingId]    = useState<string | null>(null);
  const [confirmCancel,   setConfirmCancel]   = useState<MyListing | null>(null);

  const [quests,        setQuests]        = useState<Quest[]>([]);
  const [questsLoading, setQuestsLoading] = useState(true);
  const [claimingQuest, setClaimingQuest] = useState<string | null>(null);

  const [ledger,        setLedger]        = useState<FragmentTx[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(true);

  const [ready, setReady] = useState(false);

  const [latestNews,   setLatestNews]   = useState<NewsArticle | null>(null);
  const [playerHistory, setPlayerHistory] = useState<{ ts: number; count: number }[]>([]);

  useEffect(() => { document.title = "Dashboard | The Pit"; }, []);

  useEffect(() => {
    if (!sessionStorage.getItem("checkin")) {
      questsApi.checkin().catch(() => {});
      sessionStorage.setItem("checkin", "1");
    }

    dailyApi.status().then(s => {
      setClaimed(s.claimed);
      setStreak(s.streak);
    }).catch(() => {});

    profileApi.me().then(p => {
      setTotalSales(p.total_sales);
      setActiveListings(p.active_listings);
    }).catch(() => {}).finally(() => {
      setStatsLoading(false);
      setReady(true);
    });

    marketplaceApi.mine().then(list => {
      setMyListings(list);
    }).catch(() => {}).finally(() => setListingsLoading(false));

    questsApi.list().then(qs => {
      setQuests(qs);
    }).catch(() => {}).finally(() => setQuestsLoading(false));

    fragmentsApi.ledger().then(l => {
      setLedger(l.slice(0, 6));
    }).catch(() => {}).finally(() => setLedgerLoading(false));

    newsApi.list().then(articles => {
      if (articles.length > 0) setLatestNews(articles[0]);
    }).catch(() => {});

    api.get<{ ts: number; count: number }[]>("/tracker/history")
      .then(setPlayerHistory)
      .catch(() => {});
  }, []);

  async function cancelListing(id: string) {
    setCancellingId(id);
    try {
      await marketplaceApi.cancel(id);
      setMyListings(prev => prev.filter(l => l.id !== id));
      setActiveListings(prev => (prev ?? 1) - 1);
      toast.success("Listing cancelled.");
    } catch {
      toast.error("Failed to cancel listing.");
    } finally {
      setCancellingId(null);
      setConfirmCancel(null);
    }
  }

  async function claimQuest(quest: Quest) {
    if (claimingQuest || quest.claimed || quest.progress < quest.objective_count) return;
    setClaimingQuest(quest.id);
    try {
      const res = await questsApi.claim(quest.id);
      setQuests(prev => prev.map(q => q.id === quest.id ? { ...q, claimed: true } : q));
      adjustFragments(res.reward);
      toast.success(`+${res.reward.toLocaleString()} Fossils earned!`);
    } catch {
      toast.error("Failed to claim quest reward.");
    } finally {
      setClaimingQuest(null);
    }
  }

  const fragments = user?.fragments ?? 0;

  const displayedQuests = [...quests].sort((a, b) => {
    const score = (q: Quest) => {
      if (q.claimed) return -1;
      if (q.progress >= q.objective_count) return 2;
      if (q.progress > 0) return 1;
      return 0;
    };
    return score(b) - score(a);
  }).slice(0, 4);

  return (
    <AppLayout>
      {showGifts && <LoginGiftsModal onClose={() => setShowGifts(false)} onClaimed={() => setClaimed(true)} />}
      {confirmCancel && (
        <ConfirmModal
          title="Cancel Listing"
          description={`Remove your ${confirmCancel.species} listing from the marketplace? The dino will not be returned automatically.`}
          confirmLabel="Cancel Listing"
          loading={cancellingId === confirmCancel.id}
          onConfirm={() => cancelListing(confirmCancel.id)}
          onCancel={() => setConfirmCancel(null)}
        />
      )}

      <div
        className="relative -m-5 sm:-m-6 lg:-m-8 min-h-screen overflow-hidden transition-opacity duration-300"
        style={{
          opacity: ready ? 1 : 0,
          backgroundImage: "url('/banner-dashboard.png')",
          backgroundSize: "cover",
          backgroundPosition: "center 60%",
          backgroundRepeat: "no-repeat",
        }}>
        <div className="absolute inset-0 pointer-events-none" style={{
          zIndex: 0,
          background: "linear-gradient(145deg, rgba(3,5,2,0.97) 0%, rgba(5,8,3,0.96) 40%, rgba(4,7,2,0.93) 70%, rgba(3,5,2,0.87) 100%)",
        }} />
        <div className="absolute inset-0 pointer-events-none" style={{
          zIndex: 0,
          background: "radial-gradient(ellipse 50% 45% at 85% 95%, rgba(212,82,10,0.12) 0%, transparent 60%)",
        }} />
        <div className="absolute inset-0 pointer-events-none" style={{
          zIndex: 0,
          opacity: 0.018,
          backgroundImage: "radial-gradient(rgba(212,82,10,1) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }} />

        <div className="relative p-5 sm:p-6 lg:p-8" style={{ zIndex: 1 }}>

          {/* ── Cinematic header ── */}
          <div className="relative mb-8 overflow-hidden" style={{
            clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 22px), calc(100% - 22px) 100%, 0 100%)",
            background: "linear-gradient(125deg, rgba(212,82,10,0.13) 0%, rgba(6,9,4,0.88) 55%, rgba(4,8,3,0.92) 100%)",
            border: "1px solid rgba(212,82,10,0.18)",
            minHeight: 130,
          }}>
            <img src="/banner-dashboard.png" alt="" aria-hidden
              className="absolute select-none pointer-events-none"
              style={{ right: "-2%", top: "50%", transform: "translateY(-50%)", height: "190%", opacity: 0.18, filter: "brightness(0.7) saturate(0.6)" }}
            />
            <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
              background: "linear-gradient(90deg, #d4520a 0%, #e87a28 18%, rgba(212,82,10,0.2) 55%, transparent 100%)",
              boxShadow: "0 0 16px rgba(212,82,10,0.5)",
            }} />
            <div className="absolute bottom-0 left-0 right-0 h-[1px]" style={{
              background: "linear-gradient(90deg, rgba(212,82,10,0.4), rgba(212,82,10,0.08) 60%, transparent)",
            }} />
            <div className="absolute top-0 left-0 bottom-0 w-1 pointer-events-none" style={{
              background: "linear-gradient(180deg, #d4520a 0%, rgba(212,82,10,0.1) 80%, transparent 100%)",
            }} />
            <div className="absolute top-3 right-4 font-mono text-[0.52rem] tracking-[4px] uppercase hidden sm:block"
              style={{ color: "rgba(212,82,10,0.35)" }}>FOSSILS</div>
            <div className="absolute top-3 sm:top-7 right-3 sm:right-5 flex items-center gap-1">
              <FragmentIcon size={13} color="#d4520a" />
              <span className="font-heading text-[1.3rem] sm:text-[1.9rem] tracking-[2px]"
                style={{ color: "#d4520a", textShadow: "0 0 24px rgba(212,82,10,0.55)" }}>
                {fragments.toLocaleString()}
              </span>
            </div>

            <div className="relative z-10 p-5 sm:p-7 pr-24 sm:pr-36 flex items-center gap-4 sm:gap-5">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.username}
                  className="w-12 h-12 sm:w-[68px] sm:h-[68px] flex-shrink-0 object-cover"
                  style={{
                    clipPath: "polygon(0 0,calc(100% - 9px) 0,100% 9px,100% 100%,9px 100%,0 calc(100% - 9px))",
                    border: "1px solid rgba(212,82,10,0.4)", boxShadow: "0 0 20px rgba(212,82,10,0.2)",
                  }}
                />
              ) : (
                <div className="w-12 h-12 sm:w-[68px] sm:h-[68px] flex-shrink-0 flex items-center justify-center"
                  style={{
                    clipPath: "polygon(0 0,calc(100% - 9px) 0,100% 9px,100% 100%,9px 100%,0 calc(100% - 9px))",
                    background: "rgba(212,82,10,0.12)", border: "1px solid rgba(212,82,10,0.3)",
                  }}>
                  <span className="font-heading text-[1.8rem] text-isle-orange">{user?.username?.[0]?.toUpperCase() ?? "?"}</span>
                </div>
              )}

              <div className="flex-1 min-w-0">
                <p className="font-mono text-[0.62rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Welcome back</p>
                <h1 className="font-heading leading-none tracking-[3px] uppercase truncate"
                  style={{ fontSize: "clamp(1.6rem, 3vw, 2.4rem)", color: "var(--text-1)" }}>
                  {user?.username ?? "Survivor"}
                </h1>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  <span className="font-mono text-[0.62rem] tracking-[2px] uppercase capitalize" style={{ color: "rgba(255,255,255,0.3)" }}>
                    {user?.role ?? "User"}
                  </span>
                  {user?.patreon_tier && user.patreon_tier !== "none" && (
                    <>
                      <span style={{ color: "rgba(255,255,255,0.15)" }}>·</span>
                      <span className="font-mono text-[0.62rem] tracking-[2px] uppercase" style={{ color: tierInfo.color }}>
                        {user.patreon_tier.replace(/_/g, " ")}
                      </span>
                    </>
                  )}
                  {streak > 0 && (
                    <>
                      <span style={{ color: "rgba(255,255,255,0.15)" }}>·</span>
                      <span className="flex items-center gap-1 font-mono text-[0.62rem] tracking-[1px]" style={{ color: "#d4520a" }}>
                        <Flame size={9} /> {streak}d streak
                      </span>
                    </>
                  )}
                  {!statsLoading && (activeListings ?? 0) > 0 && (
                    <>
                      <span style={{ color: "rgba(255,255,255,0.15)" }}>·</span>
                      <span className="font-mono text-[0.62rem] tracking-[1px]" style={{ color: "#00e5ff" }}>
                        {activeListings} listing{(activeListings ?? 0) !== 1 ? "s" : ""}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── Server status bar ── */}
          <Link to="/tracker"
            className="w-full mb-4 flex items-center gap-3 px-4 py-2.5 transition-all duration-200 hover:brightness-110 group"
            style={{
              clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
              background: server.rconConnected ? "rgba(90,170,48,0.05)" : "rgba(255,68,68,0.04)",
              border: `1px solid ${server.rconConnected ? "rgba(90,170,48,0.15)" : "rgba(255,68,68,0.1)"}`,
            }}>
            <div className="w-2 h-2 rounded-full flex-shrink-0"
              style={{
                background: server.rconConnected ? "#5aaa30" : "#ff4444",
                boxShadow: server.rconConnected ? "0 0 8px rgba(90,170,48,0.9)" : "0 0 6px rgba(255,68,68,0.7)",
                animation: server.rconConnected ? "pulse-dot 2s ease-in-out infinite" : undefined,
              }} />
            <span className="font-mono text-[0.72rem] tracking-[1.5px] uppercase font-bold"
              style={{ color: server.rconConnected ? "#5aaa30" : "rgba(255,68,68,0.7)" }}>
              {server.rconConnected ? "Server Online" : "Server Offline"}
            </span>
            {server.rconConnected && (
              <>
                <span className="font-mono text-[0.65rem] text-isle-text3">
                  {server.serverName}
                </span>
                <span className="font-mono text-[0.68rem]" style={{ color: "rgba(255,255,255,0.35)" }}>
                  {server.playerCount}<span style={{ color: "rgba(255,255,255,0.18)" }}>/{server.maxPlayers}</span> players
                </span>
              </>
            )}
            {!server.rconConnected && (
              <span className="font-mono text-[0.65rem] text-isle-text3">RCON not connected</span>
            )}
            <span className="ml-auto font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 group-hover:text-isle-green transition-colors">
              Live Tracker →
            </span>
          </Link>

          {/* ── Daily bonus banner ── */}
          <button onClick={() => setShowGifts(true)}
            className="w-full mb-6 flex items-center gap-4 px-5 py-4 transition-all duration-200 hover:brightness-110 relative overflow-hidden group text-left"
            style={{
              clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,16px 100%,0 calc(100% - 16px))",
              background: claimed
                ? "linear-gradient(90deg,rgba(212,82,10,0.07) 0%,transparent 100%)"
                : "linear-gradient(90deg,rgba(255,215,0,0.11) 0%,rgba(212,82,10,0.07) 55%,transparent 100%)",
              border: `1px solid ${claimed ? "rgba(212,82,10,0.2)" : "rgba(255,215,0,0.38)"}`,
            }}>
            {!claimed && (
              <div className="absolute inset-0 pointer-events-none" style={{
                background: "radial-gradient(ellipse 45% 100% at 0% 50%,rgba(255,215,0,0.07) 0%,transparent 70%)",
                animation: "fog-breathe 3s ease-in-out infinite",
              }} />
            )}
            <div className="flex-shrink-0 w-11 h-11 flex items-center justify-center relative z-10"
              style={{
                background: claimed ? "rgba(212,82,10,0.1)" : "rgba(255,215,0,0.14)",
                border: `1px solid ${claimed ? "rgba(212,82,10,0.3)" : "rgba(255,215,0,0.5)"}`,
                clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
              }}>
              <Gift size={18} style={{ color: claimed ? "#d4520a" : "#ffd700" }} />
            </div>
            <div className="flex-1 relative z-10">
              <p className="font-mono text-[0.82rem] tracking-[1px] text-isle-text1 mb-0.5">
                {claimed ? "Daily bonus claimed" : "Daily login gift available"}
              </p>
              <p className="font-mono text-[0.68rem] text-isle-text3">
                {claimed ? "Come back tomorrow · Click to view all rewards" : "Click to claim your Fossils for today"}
              </p>
            </div>
            {!claimed && (
              <div className="flex-shrink-0 relative z-10 px-4 py-2 font-mono text-[0.72rem] tracking-[2px] uppercase font-bold text-black"
                style={{
                  background: "linear-gradient(135deg,#ffd700,#e8a800)",
                  clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,6px 100%,0 calc(100% - 6px))",
                  boxShadow: "0 0 14px rgba(255,215,0,0.35)",
                }}>
                <Zap size={12} className="inline mr-1.5" />
                Open Gift
              </div>
            )}
          </button>

          {/* ── Main grid ── */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mb-5">

            {/* Quick actions */}
            <div>
              <p className="font-mono text-[0.65rem] tracking-[4px] uppercase mb-3" style={{ color: "rgba(255,255,255,0.22)" }}>Navigate</p>
              <div className="flex flex-col gap-2">
                {QUICK_ACTIONS.map(({ icon: Icon, label, sub, to, color, glow }) => (
                  <Link key={to} to={to}
                    className="flex items-center gap-3.5 px-4 py-3.5 transition-all duration-150 hover:-translate-y-px group relative overflow-hidden"
                    style={{
                      clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                      background: `${color}07`, border: `1px solid ${color}18`,
                    }}>
                    <div className="absolute left-0 top-0 bottom-0 w-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      style={{ background: `linear-gradient(180deg,${color} 0%,${color}30 100%)` }} />
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                      style={{ background: `radial-gradient(ellipse 70% 100% at 0% 50%,${glow} 0%,transparent 75%)` }} />
                    <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center relative z-10"
                      style={{ background: `${color}10`, border: `1px solid ${color}25` }}>
                      <Icon size={14} style={{ color }} />
                    </div>
                    <div className="flex-1 relative z-10">
                      <p className="font-mono text-[0.76rem] tracking-[1.5px] uppercase font-bold" style={{ color }}>{label}</p>
                      <p className="font-mono text-[0.61rem]" style={{ color: "rgba(255,255,255,0.28)" }}>{sub}</p>
                    </div>
                    <ChevronRight size={12} className="group-hover:translate-x-0.5 transition-transform relative z-10" style={{ color: "rgba(255,255,255,0.2)" }} />
                  </Link>
                ))}
              </div>

              {/* Latest news snippet */}
              {latestNews && (
                <div className="mt-4">
                  <p className="font-mono text-[0.65rem] tracking-[4px] uppercase mb-3" style={{ color: "rgba(255,255,255,0.22)" }}>Latest News</p>
                  <Link to="/news"
                    className="block px-4 py-3.5 relative overflow-hidden group transition-all hover:brightness-110"
                    style={{
                      clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                      background: "rgba(212,82,10,0.06)",
                      border: "1px solid rgba(212,82,10,0.18)",
                    }}>
                    <div className="absolute top-0 left-0 right-0 h-[1px]"
                      style={{ background: "linear-gradient(90deg,rgba(212,82,10,0.5),transparent)" }} />
                    <p className="font-mono text-[0.6rem] tracking-[3px] uppercase mb-1.5" style={{ color: "rgba(212,82,10,0.6)" }}>
                      {latestNews.type}
                    </p>
                    <p className="font-mono text-[0.76rem] text-isle-text1 leading-snug line-clamp-2 mb-1.5">
                      {latestNews.title}
                    </p>
                    <div className="flex items-center gap-1 font-mono text-[0.6rem]" style={{ color: "rgba(255,255,255,0.3)" }}>
                      <ArrowUpRight size={9} />
                      Read more
                    </div>
                  </Link>
                </div>
              )}
            </div>

            {/* Quests */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="font-mono text-[0.65rem] tracking-[4px] uppercase" style={{ color: "rgba(255,255,255,0.22)" }}>Quests</p>
                <Link to="/quests" className="flex items-center gap-1 font-mono text-[0.6rem] tracking-[2px] uppercase transition-all hover:brightness-125"
                  style={{ color: "rgba(255,255,255,0.28)" }}>
                  All quests <ChevronRight size={9} />
                </Link>
              </div>

              <div className="flex flex-col gap-2">
                {questsLoading ? (
                  [1, 2, 3].map(i => (
                    <div key={i} className="h-16 animate-pulse" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }} />
                  ))
                ) : displayedQuests.length === 0 ? (
                  <div className="flex flex-col items-center py-8 gap-2">
                    <Award size={24} style={{ color: "rgba(255,255,255,0.1)" }} />
                    <p className="font-mono text-[0.68rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>
                      No quests available
                    </p>
                  </div>
                ) : (
                  displayedQuests.map(quest => {
                    const rc      = QUEST_RARITY_COLOR[quest.rarity] ?? "#aaa";
                    const pct     = Math.min((quest.progress / quest.objective_count) * 100, 100);
                    const done    = quest.progress >= quest.objective_count;
                    const claimed = quest.claimed;
                    return (
                      <div key={quest.id} className="relative overflow-hidden p-3.5 group"
                        style={{
                          clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                          background: claimed
                            ? "rgba(255,255,255,0.01)"
                            : done
                              ? `linear-gradient(125deg,${rc}0d 0%,rgba(4,6,3,0.94) 70%)`
                              : "rgba(4,6,3,0.88)",
                          border: `1px solid ${claimed ? "rgba(255,255,255,0.05)" : done ? `${rc}35` : "rgba(255,255,255,0.07)"}`,
                          opacity: claimed ? 0.45 : 1,
                        }}>
                        {done && !claimed && (
                          <div className="absolute top-0 left-0 right-0 h-[2px]"
                            style={{ background: `linear-gradient(90deg,${rc},${rc}30 60%,transparent)`, boxShadow: `0 0 6px ${rc}60` }} />
                        )}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="font-mono text-[0.58rem] tracking-[1.5px] uppercase px-1.5 py-0.5"
                                style={{ background: `${rc}15`, border: `1px solid ${rc}28`, color: rc }}>
                                {quest.rarity}
                              </span>
                              <span className="font-mono text-[0.58rem] uppercase px-1.5 py-0.5"
                                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }}>
                                {quest.type}
                              </span>
                            </div>
                            <p className={cn("font-mono text-[0.76rem] leading-snug", claimed ? "text-isle-text3 line-through" : "text-isle-text1")}>
                              {quest.title}
                            </p>
                          </div>
                          <div className="flex-shrink-0">
                            {claimed ? (
                              <CheckCircle2 size={15} style={{ color: "#5aaa30" }} />
                            ) : done ? (
                              <button
                                onClick={() => claimQuest(quest)}
                                disabled={claimingQuest === quest.id}
                                className="flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[0.62rem] tracking-[1.5px] uppercase font-bold text-black transition-all hover:brightness-110 disabled:opacity-60"
                                style={{
                                  background: `linear-gradient(135deg,${rc},${rc}cc)`,
                                  clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,5px 100%,0 calc(100% - 5px))",
                                }}>
                                {claimingQuest === quest.id
                                  ? <Loader2 size={10} className="animate-spin" />
                                  : <Zap size={10} />}
                                Claim
                              </button>
                            ) : (
                              <Circle size={15} style={{ color: "rgba(255,255,255,0.15)" }} />
                            )}
                          </div>
                        </div>
                        {/* Progress bar */}
                        {!claimed && (
                          <div>
                            <div className="w-full h-1 overflow-hidden mb-1" style={{ background: "rgba(255,255,255,0.05)" }}>
                              <div className="h-full transition-all duration-700"
                                style={{
                                  width: `${pct}%`,
                                  background: `linear-gradient(90deg,${rc}70,${rc})`,
                                  boxShadow: done ? `0 0 6px ${rc}` : "none",
                                }} />
                            </div>
                            <div className="flex items-center justify-between">
                              <p className="font-mono text-[0.58rem]" style={{ color: "rgba(255,255,255,0.25)" }}>
                                {quest.progress}/{quest.objective_count}
                              </p>
                              <div className="flex items-center gap-1">
                                <FragmentIcon size={8} color={rc} />
                                <span className="font-mono text-[0.6rem]" style={{ color: rc }}>
                                  +{quest.reward_fragments.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right col: Patreon tier + Your listings */}
            <div className="md:col-span-2 lg:col-span-1 flex flex-col gap-5">

              {/* Patreon tier */}
              <div className="relative overflow-hidden p-5" style={{
                clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
                background: `linear-gradient(130deg,${tierInfo.color}08 0%,rgba(4,6,3,0.94) 60%)`,
                border: `1px solid ${tierInfo.color}22`,
              }}>
                <div className="absolute top-0 left-0 w-full h-[2px]"
                  style={{ background: `linear-gradient(90deg,${tierInfo.color}70,${tierInfo.color}10 60%,transparent)` }} />
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-mono text-[0.62rem] tracking-[3px] uppercase mb-0.5" style={{ color: "rgba(255,255,255,0.25)" }}>
                      Patreon Tier
                    </p>
                    <p className="font-mono text-[0.88rem] tracking-[2px] uppercase font-bold capitalize" style={{ color: tierInfo.color }}>
                      {user?.patreon_tier === "none" || !user?.patreon_tier ? "No Tier" : user.patreon_tier.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Star size={11} style={{ color: tierInfo.color, opacity: 0.7 }} />
                    <span className="font-mono text-[0.65rem] uppercase tracking-[1px]" style={{ color: "rgba(255,255,255,0.28)" }}>
                      Next: <span style={{ color: tierInfo.color }}>{tierInfo.next}</span>
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 overflow-hidden mb-2" style={{ background: "rgba(255,255,255,0.05)" }}>
                  <div className="h-full transition-all duration-1000" style={{
                    width: `${tierInfo.pct}%`,
                    background: `linear-gradient(90deg,${tierInfo.color}50,${tierInfo.color})`,
                    boxShadow: `0 0 8px ${tierInfo.color}90`,
                  }} />
                </div>
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[0.63rem]" style={{ color: "rgba(255,255,255,0.25)" }}>
                    {user?.patreon_tier === "one_above_all" ? "Maximum tier reached." : "Link Patreon to unlock bonuses"}
                  </p>
                  <Link to="/patreon" className="font-mono text-[0.63rem] tracking-[2px] uppercase flex items-center gap-1 hover:brightness-125 transition-all" style={{ color: tierInfo.color }}>
                    View tiers <ChevronRight size={10} />
                  </Link>
                </div>
              </div>

              {/* Your active listings */}
              <div className="flex-1 relative overflow-hidden p-5" style={{
                clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
                background: "rgba(4,6,3,0.93)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}>
                <div className="absolute top-0 left-0 right-0 h-[1px]"
                  style={{ background: "linear-gradient(90deg, rgba(255,255,255,0.08), transparent)" }} />
                <div className="flex items-center justify-between mb-4">
                  <p className="font-mono text-[0.65rem] tracking-[3px] uppercase" style={{ color: "rgba(255,255,255,0.28)" }}>
                    Your Listings
                    {activeListings !== null && activeListings > 0 && (
                      <span className="ml-2" style={{ color: "#d4520a" }}>{activeListings}</span>
                    )}
                  </p>
                  <Link to="/marketplace"
                    className="flex items-center gap-1.5 font-mono text-[0.63rem] tracking-[2px] uppercase hover:brightness-125 transition-all" style={{ color: "#5aaa30" }}>
                    <Plus size={10} /> New
                  </Link>
                </div>

                {listingsLoading ? (
                  <div className="flex flex-col gap-2">
                    {[1, 2].map(i => (
                      <div key={i} className="h-12 animate-pulse" style={{ background: "rgba(255,255,255,0.03)" }} />
                    ))}
                  </div>
                ) : myListings.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-5 gap-2">
                    <svg viewBox="0 0 120 60" width="80" height="40" style={{ opacity: 0.06 }}>
                      <path fill="#d4520a" d="M95,45 L90,30 C88,22 82,18 75,20 L65,22 C60,23 55,20 50,18 L35,14 C28,12 20,15 15,22 L10,30 L8,40 L15,42 L18,35 L22,42 L70,42 L73,35 L78,45 Z" />
                    </svg>
                    <p className="font-mono text-[0.68rem] tracking-[2px] uppercase text-center" style={{ color: "rgba(255,255,255,0.18)" }}>
                      No active listings
                    </p>
                    <Link to="/marketplace"
                      className="flex items-center gap-1.5 font-mono text-[0.65rem] tracking-[2px] uppercase hover:brightness-125 transition-all" style={{ color: "#5aaa30" }}>
                      Browse <ChevronRight size={10} />
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {myListings.map(listing => {
                      const rarityColor = RARITY_COLOR[listing.rarity] ?? "#aaa";
                      const expiryStr = listing.expiresAt ? (() => {
                        const diff = new Date(listing.expiresAt).getTime() - Date.now();
                        if (diff <= 0) return "Expired";
                        const h = Math.floor(diff / 3600000);
                        if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h left`;
                        return `${h}h left`;
                      })() : null;
                      const urgent = listing.expiresAt ? (new Date(listing.expiresAt).getTime() - Date.now()) < 3 * 3600000 : false;
                      return (
                        <div key={listing.id}
                          className="flex items-center gap-3 px-3 py-2.5 group"
                          style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                          <div className="w-0.5 self-stretch flex-shrink-0" style={{ background: rarityColor, opacity: 0.5 }} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-mono text-[0.76rem] text-isle-text1 font-bold truncate">
                                {listing.dinoName ?? listing.species}
                              </p>
                              <span className="font-mono text-[0.58rem] tracking-[1px] uppercase px-1.5 py-0.5 flex-shrink-0"
                                style={{ background: `${rarityColor}15`, border: `1px solid ${rarityColor}30`, color: rarityColor }}>
                                {listing.rarity}
                              </span>
                            </div>
                            {expiryStr && (
                              <p className="font-mono text-[0.58rem] mt-0.5" style={{ color: urgent ? "#ff6464" : "rgba(255,255,255,0.28)" }}>
                                ⏱ {expiryStr}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <div className="flex items-center gap-1">
                              <FragmentIcon size={10} color="#d4520a" />
                              <span className="font-mono text-[0.74rem] font-bold" style={{ color: "#d4520a" }}>
                                {listing.price.toLocaleString()}
                              </span>
                            </div>
                            <button
                              onClick={() => setConfirmCancel(listing)}
                              disabled={cancellingId === listing.id}
                              className={cn(
                                "flex items-center justify-center w-6 h-6 transition-all opacity-0 group-hover:opacity-100",
                                "hover:bg-red-500/20 text-isle-text3 hover:text-red-400 disabled:opacity-30"
                              )}
                              title="Cancel listing">
                              {cancellingId === listing.id
                                ? <Loader2 size={11} className="animate-spin" />
                                : <X size={11} />}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── Server player count chart ── */}
          {playerHistory.length >= 2 && (
            <div className="relative overflow-hidden mb-5" style={{
              clipPath: "polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,18px 100%,0 calc(100% - 18px))",
              background: "rgba(4,6,3,0.93)",
              border: "1px solid rgba(90,170,48,0.12)",
            }}>
              <div className="absolute top-0 left-0 right-0 h-[2px]"
                style={{ background: "linear-gradient(90deg,rgba(90,170,48,0.4),rgba(90,170,48,0.08) 50%,transparent)" }} />
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Activity size={13} style={{ color: "#5aaa30" }} />
                    <div>
                      <p className="font-mono text-[0.65rem] tracking-[4px] uppercase" style={{ color: "rgba(255,255,255,0.22)" }}>Server Traffic</p>
                      <p className="font-mono text-[0.58rem] text-isle-text3 opacity-60">Player count over time</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[0.75rem] font-bold" style={{ color: "#5aaa30" }}>
                      {server.playerCount} online
                    </p>
                    <p className="font-mono text-[0.58rem] text-isle-text3 opacity-50">
                      peak {Math.max(...playerHistory.map(p => p.count))}
                    </p>
                  </div>
                </div>
                <div className="h-24">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={playerHistory.map(p => ({ time: p.ts, count: p.count }))} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="grad-players" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#5aaa30" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#5aaa30" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <YAxis domain={[0, "auto"]} hide />
                      <XAxis dataKey="time" hide />
                      <Tooltip
                        contentStyle={{ background: "#111", border: "1px solid rgba(90,170,48,0.3)", borderRadius: 0, fontSize: "0.65rem", fontFamily: "monospace" }}
                        itemStyle={{ color: "#5aaa30" }}
                        formatter={(v: number) => [v, "players"]}
                        labelFormatter={(ts: number) => new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      />
                      <Area type="monotone" dataKey="count" stroke="#5aaa30" strokeWidth={1.5}
                        fill="url(#grad-players)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* ── Fragment activity strip ── */}
          {(!ledgerLoading && ledger.length > 0) && (
            <div className="relative overflow-hidden p-5" style={{
              clipPath: "polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,18px 100%,0 calc(100% - 18px))",
              background: "rgba(4,6,3,0.93)",
              border: "1px solid rgba(255,255,255,0.07)",
            }}>
              <div className="absolute top-0 left-0 right-0 h-[1px]"
                style={{ background: "linear-gradient(90deg,rgba(212,82,10,0.2),rgba(212,82,10,0.04) 50%,transparent)" }} />
              <div className="flex items-center justify-between mb-4">
                <p className="font-mono text-[0.65rem] tracking-[4px] uppercase" style={{ color: "rgba(255,255,255,0.22)" }}>
                  Recent Activity
                </p>
                <Link to="/fragments"
                  className="font-mono text-[0.6rem] tracking-[2px] uppercase flex items-center gap-1 hover:brightness-125 transition-all" style={{ color: "rgba(255,255,255,0.28)" }}>
                  Ledger <ChevronRight size={9} />
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {ledger.map(tx => {
                  const isGain = tx.delta > 0;
                  const color  = isGain ? "#5aaa30" : "#d4520a";
                  return (
                    <div key={tx.id} className="flex items-center gap-3 px-3 py-2"
                      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                      <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center"
                        style={{ background: `${color}12`, border: `1px solid ${color}25` }}>
                        {isGain
                          ? <ArrowUpRight size={11} style={{ color }} />
                          : <ArrowDownRight size={11} style={{ color }} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-[0.68rem] text-isle-text2 truncate">{tx.reason}</p>
                        <p className="font-mono text-[0.58rem] text-isle-text3">
                          {new Date(tx.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <FragmentIcon size={9} color={color} />
                        <span className="font-mono text-[0.72rem] font-bold" style={{ color }}>
                          {isGain ? "+" : ""}{tx.delta.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </div>
    </AppLayout>
  );
}
