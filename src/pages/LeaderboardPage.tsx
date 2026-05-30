import { useState, useEffect } from "react";
import { Trophy, Gem, ShoppingBag, Star, Crown } from "lucide-react";
import { SkeletonPodium, SkeletonRow } from "@/components/ui/Skeleton";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { api } from "@/lib/api";
import { FragmentIcon } from "@/components/svg/DinoSVGs";

const TIER_COLOR: Record<string, string> = {
  none: "#555", lone_survivor: "#4ade80", pack_hunter: "#fb923c", alpha: "#f43f5e", one_above_all: "#ffd700",
};

const TABS = [
  { id: "fragments", label: "Fossils",     icon: Gem,         color: "#d4520a", accent: "rgba(212,82,10,0.12)" },
  { id: "sales",     label: "Top Sellers", icon: ShoppingBag, color: "#00e5ff", accent: "rgba(0,229,255,0.1)"  },
  { id: "rating",    label: "Best Rated",  icon: Star,        color: "#ffd700", accent: "rgba(255,215,0,0.1)"  },
] as const;

type Tab = typeof TABS[number]["id"];

interface LBUser {
  id: string; username: string; avatar_url: string | null;
  patreon_tier: string; role: string;
  fragments?: number; total_sales?: number;
  avg_rating?: number; review_count?: number;
}

const MEDAL_CONFIG = [
  { rank: 1, size: "text-[2rem]",   height: "h-24", glow: 0.5 },
  { rank: 2, size: "text-[1.6rem]", height: "h-16", glow: 0.35 },
  { rank: 3, size: "text-[1.4rem]", height: "h-12", glow: 0.25 },
];
const MEDAL_LABEL = ["🥇", "🥈", "🥉"];

function Avatar({ name, avatar, color, big }: { name: string; avatar: string | null; color: string; big?: boolean }) {
  const sz = big ? "w-14 h-14" : "w-10 h-10";
  if (avatar) return (
    <img src={avatar} alt={name} className={`${sz} rounded-sm object-cover flex-shrink-0`}
      style={{ border: `2px solid ${color}50` }} />
  );
  return (
    <div className={`${sz} rounded-sm flex items-center justify-center flex-shrink-0 font-heading ${big ? "text-lg" : "text-sm"}`}
      style={{ background: `${color}15`, border: `2px solid ${color}40`, color }}>
      {name[0].toUpperCase()}
    </div>
  );
}

function getValue(tab: Tab, p: LBUser) {
  if (tab === "fragments") return (
    <span className="flex items-center gap-1.5">
      <FragmentIcon size={12} color="#d4520a" />
      <span style={{ color: "#d4520a" }}>{(p.fragments ?? 0).toLocaleString()}</span>
    </span>
  );
  if (tab === "sales") return <span style={{ color: "#00e5ff" }}>{p.total_sales ?? 0} sold</span>;
  return (
    <span className="flex items-center gap-1" style={{ color: "#ffd700" }}>
      <Star size={11} fill="#ffd700" />
      {p.avg_rating?.toFixed(1)}
      <span className="text-isle-text3 text-[0.65rem]">({p.review_count})</span>
    </span>
  );
}

function PodiumCard({ player, rank, tab }: { player: LBUser; rank: number; tab: Tab }) {
  const current = TABS.find(t => t.id === tab)!;
  const tierColor = TIER_COLOR[player.patreon_tier] ?? "#555";
  const cfg = MEDAL_CONFIG[rank - 1];
  const isFirst = rank === 1;

  return (
    <div className="flex flex-col items-center gap-3 flex-1">
      {/* Medal */}
      <span className={cfg.size}>{MEDAL_LABEL[rank - 1]}</span>

      {/* Card */}
      <div className="w-full relative overflow-hidden transition-all duration-300 hover:-translate-y-1"
        style={{
          clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px))",
          background: isFirst
            ? `linear-gradient(145deg, ${current.accent} 0%, rgba(6,9,4,0.92) 100%)`
            : "rgba(255,255,255,0.03)",
          border: `1px solid ${isFirst ? current.color + "35" : "rgba(255,255,255,0.09)"}`,
          boxShadow: isFirst ? `0 0 40px ${current.color}${Math.round(cfg.glow * 255).toString(16).padStart(2,"0")}` : undefined,
        }}>
        {isFirst && (
          <div className="absolute top-0 left-0 right-0 h-[2px]"
            style={{ background: `linear-gradient(90deg,${current.color},${current.color}44,transparent)`, boxShadow: `0 0 10px ${current.color}80` }} />
        )}
        <div className="p-4 flex flex-col items-center gap-3 text-center">
          <Avatar name={player.username} avatar={player.avatar_url} color={tierColor} big={isFirst} />
          <div>
            <Link to={`/profile/${player.username}`}
              className="font-mono text-[0.88rem] font-bold text-isle-text1 hover:text-isle-green transition-colors block truncate max-w-[120px]">
              {player.username}
            </Link>
            {player.patreon_tier && player.patreon_tier !== "none" && (
              <div className="flex items-center justify-center gap-1 mt-0.5">
                <Crown size={9} style={{ color: tierColor }} />
                <span className="font-mono text-[0.6rem] capitalize" style={{ color: tierColor }}>{player.patreon_tier.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</span>
              </div>
            )}
          </div>
          <div className="font-mono text-[0.85rem] font-bold">{getValue(tab, player)}</div>
        </div>
      </div>

      {/* Podium block */}
      <div className={`w-full ${cfg.height}`}
        style={{
          background: isFirst
            ? `linear-gradient(180deg,${current.color}25 0%,${current.color}08 100%)`
            : "rgba(255,255,255,0.04)",
          border: `1px solid ${isFirst ? current.color + "25" : "rgba(255,255,255,0.06)"}`,
          borderBottom: "none",
        }} />
    </div>
  );
}

export default function LeaderboardPage() {
  const [tab, setTab]       = useState<Tab>("fragments");
  const [data, setData]     = useState<Record<Tab, LBUser[]>>({ fragments: [], sales: [], rating: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => { document.title = "Leaderboard | The Pit"; }, []);

  useEffect(() => {
    api.get<{ fragments: LBUser[]; sales: LBUser[]; rating: LBUser[] }>("/leaderboards")
      .then(d => setData({ fragments: d.fragments, sales: d.sales, rating: d.rating }))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const current = TABS.find(t => t.id === tab)!;
  const players = data[tab];
  const top3 = players.slice(0, 3);
  const rest  = players.slice(3);

  return (
    <AppLayout>
      {/* Header */}
      <div className="relative mb-8 overflow-hidden px-7 py-6" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(255,215,0,0.08) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(255,215,0,0.15)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #ffd700 0%, #e8c200 20%, rgba(255,215,0,0.12) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(255,215,0,0.4)",
        }} />
        <div className="flex items-center gap-3">
          <Trophy size={20} style={{ color: "#ffd700" }} />
          <div>
            <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Rankings</p>
            <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Leaderboard</h1>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 flex-wrap">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className="flex items-center gap-2 px-4 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase transition-all"
            style={tab === t.id ? {
              background: t.accent,
              border: `1px solid ${t.color}40`,
              color: t.color,
              clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
            } : {
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.07)",
              color: "rgba(255,255,255,0.35)",
            }}>
            <t.icon size={12} />
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <>
          <div className="mb-10 px-4">
            <div className="flex items-end gap-4 w-full max-w-lg mx-auto">
              <SkeletonPodium />
              <SkeletonPodium />
              <SkeletonPodium />
            </div>
          </div>
          <div style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
            {Array.from({ length: 7 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        </>
      ) : players.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Trophy size={40} className="text-isle-text3 opacity-15" />
          <p className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-text3 opacity-40">No data yet</p>
        </div>
      ) : (
        <>
          {/* Podium — top 3 */}
          {top3.length > 0 && (
            <div className="mb-10 px-2 sm:px-4">
              {/* Mobile: 1st on top, 2nd+3rd below. sm+: classic 2nd | 1st | 3rd */}
              <div className="sm:hidden flex flex-col gap-4 max-w-xs mx-auto">
                {top3.length >= 1 && <PodiumCard player={top3[0]} rank={1} tab={tab} />}
                <div className="flex gap-3">
                  {top3.length >= 2 && <PodiumCard player={top3[1]} rank={2} tab={tab} />}
                  {top3.length >= 3 && <PodiumCard player={top3[2]} rank={3} tab={tab} />}
                </div>
              </div>
              <div className="hidden sm:flex items-end gap-4 max-w-lg mx-auto">
                {top3.length >= 2 && <PodiumCard player={top3[1]} rank={2} tab={tab} />}
                {top3.length >= 1 && <PodiumCard player={top3[0]} rank={1} tab={tab} />}
                {top3.length >= 3 && <PodiumCard player={top3[2]} rank={3} tab={tab} />}
              </div>
            </div>
          )}

          {/* Rest of the list (4th onward) */}
          {rest.length > 0 && (
            <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <div className="flex items-center gap-4 px-5 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <span className="font-mono text-[0.65rem] tracking-[3px] uppercase text-isle-text3 w-8">#</span>
                <span className="font-mono text-[0.65rem] tracking-[3px] uppercase text-isle-text3 flex-1">Player</span>
                <span className="font-mono text-[0.65rem] tracking-[3px] uppercase text-isle-text3">{current.label}</span>
              </div>

              {rest.map((p, i) => {
                const tierColor = TIER_COLOR[p.patreon_tier] ?? "#555";
                return (
                  <div key={p.id}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/[0.02] transition-colors"
                    style={{ borderBottom: i < rest.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                    <span className="font-mono text-[0.78rem] w-8 text-center flex-shrink-0"
                      style={{ color: "rgba(255,255,255,0.2)" }}>
                      {i + 4}
                    </span>

                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Avatar name={p.username} avatar={p.avatar_url} color={tierColor} />
                      <div className="min-w-0">
                        <Link to={`/profile/${p.username}`}
                          className="font-mono text-[0.85rem] text-isle-text1 hover:text-isle-green transition-colors block truncate">
                          {p.username}
                        </Link>
                        {p.patreon_tier && p.patreon_tier !== "none" && (
                          <div className="flex items-center gap-1 mt-0.5">
                            <Crown size={9} style={{ color: tierColor }} />
                            <span className="font-mono text-[0.6rem] capitalize" style={{ color: tierColor }}>{p.patreon_tier.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="font-mono text-[0.85rem] font-bold flex-shrink-0">
                      {getValue(tab, p)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </AppLayout>
  );
}
