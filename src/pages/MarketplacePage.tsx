import { useState, useEffect, useCallback, useRef } from "react";
import { Search, SlidersHorizontal, X, ShoppingCart, TrendingUp, Plus, Trash2, RefreshCw, Clock, Star, Zap, ChevronRight, Heart, Bell, BellRing, Gavel, Timer, Trophy, ChevronUp } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { AreaChart, Area, Tooltip, ResponsiveContainer, YAxis } from "recharts";
import AppLayout from "@/components/layout/AppLayout";
import { SPECIES_SILHOUETTE } from "@/components/svg/SpeciesSilhouettes";
import { FragmentIcon } from "@/components/svg/DinoSVGs";
import CreateListingModal from "@/components/marketplace/CreateListingModal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { marketplaceApi, auctionsApi, type Listing, type MyListing, type Auction, type Rarity, type RecentSales } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useNotificationStore } from "@/stores/notificationStore";
import { cn } from "@/lib/utils";

const RARITY_META: Record<Rarity, { color: string; bg: string; border: string; glow: string }> = {
  common:    { color: "#aaa",    bg: "rgba(170,170,170,0.07)", border: "rgba(170,170,170,0.2)",  glow: "" },
  rare:      { color: "#00e5ff", bg: "rgba(0,229,255,0.07)",   border: "rgba(0,229,255,0.25)",   glow: "0 0 20px rgba(0,229,255,0.1)" },
  legendary: { color: "#ffd700", bg: "rgba(255,215,0,0.07)",   border: "rgba(255,215,0,0.25)",   glow: "0 0 20px rgba(255,215,0,0.12)" },
};

const ALL_SPECIES = [
  "Allosaurus", "Beipiaosaurus", "Carnotaurus", "Ceratosaurus",
  "Deinosuchus", "Diabloceratops", "Dilophosaurus", "Dryosaurus",
  "Gallimimus", "Giganotosaurus", "Herrerasaurus", "Hypsilophodon",
  "Maiasaura", "Omniraptor", "Pachycephalosaurus", "Pteranodon",
  "Spinosaurus", "Stegosaurus", "Tenontosaurus", "Triceratops",
  "Troodon", "Tyrannosaurus",
];

type SortKey = "price_asc" | "price_desc" | "level_desc" | "newest" | "expiring";
const SORT_OPTIONS: { label: string; value: SortKey }[] = [
  { label: "Price: Low → High", value: "price_asc"   },
  { label: "Price: High → Low", value: "price_desc"  },
  { label: "Highest Level",     value: "level_desc"  },
  { label: "Newest",            value: "newest"      },
  { label: "Expiring Soon",     value: "expiring"    },
];

type Tab = "browse" | "auctions" | "mine" | "watchlist";

function timeRemaining(expiresAt: string | null): string {
  if (!expiresAt) return "";
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h > 0)   return `${h}h ${m}m`;
  return `${m}m`;
}

function ExpiryBadge({ expiresAt, durationHours }: { expiresAt: string | null; durationHours: number }) {
  if (!expiresAt) return null;
  const remaining = timeRemaining(expiresAt);
  const diff = new Date(expiresAt).getTime() - Date.now();
  const urgent = diff < 3 * 3600000;
  return (
    <div className="flex items-center gap-1 px-1.5 py-0.5"
      style={{ background: urgent ? "rgba(255,68,68,0.1)" : "rgba(255,255,255,0.06)", border: `1px solid ${urgent ? "rgba(255,68,68,0.3)" : "rgba(255,255,255,0.1)"}` }}>
      <Clock size={8} style={{ color: urgent ? "#ff4444" : "rgba(255,255,255,0.3)" }} />
      <span className="font-mono text-[0.52rem]" style={{ color: urgent ? "#ff4444" : "rgba(255,255,255,0.4)" }}>{remaining}</span>
    </div>
  );
}

function DinoCard({ listing, onClick, isOwn, onCancel, isFav, onToggleFav }: {
  listing: Listing; onClick: () => void; isOwn: boolean; onCancel: (id: string) => void;
  isFav: boolean; onToggleFav: (id: string) => void;
}) {
  const rs = RARITY_META[listing.rarity];
  const Silhouette = SPECIES_SILHOUETTE[listing.species];
  const isLegend = listing.rarity === "legendary";

  return (
    <div
      className="relative overflow-hidden group transition-all duration-300 hover:-translate-y-1 cursor-pointer"
      style={{
        clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
        background: rs.bg, border: `1px solid ${rs.border}`, boxShadow: rs.glow,
      }}
      onClick={onClick}
    >
      {isLegend && (
        <div className="absolute inset-0 z-[1] pointer-events-none" style={{
          background: "linear-gradient(125deg,rgba(255,215,0,0.06) 0%,rgba(0,229,255,0.04) 50%,rgba(255,215,0,0.06) 100%)",
          backgroundSize: "200% 200%", animation: "shimmer-holo 3s linear infinite",
        }} />
      )}
      {isOwn && (
        <div className="absolute top-0 left-0 right-0 z-[4] flex items-center justify-between px-2 py-1"
          style={{ background: "rgba(212,82,10,0.12)", borderBottom: "1px solid rgba(212,82,10,0.2)" }}>
          <span className="font-mono text-[0.52rem] tracking-[1.5px] uppercase text-isle-green">Your Listing</span>
          <button onClick={e => { e.stopPropagation(); onCancel(listing.id); }} className="text-isle-text3 hover:text-isle-red transition-colors" title="Cancel listing">
            <Trash2 size={10} />
          </button>
        </div>
      )}
      <div className={cn("relative h-[120px] flex items-end justify-center overflow-hidden", isOwn && "mt-6")}>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4/5 h-4 rounded-full blur-md"
          style={{ background: `radial-gradient(ellipse, ${rs.color}25 0%, transparent 70%)` }} />
        {Silhouette && (
          <Silhouette fill={rs.color} opacity={isLegend ? 0.9 : listing.rarity === "rare" ? 0.8 : 0.5}
            className="w-full h-full px-4 py-3 object-contain relative z-[2]" />
        )}
        {/* Badges */}
        <div className="absolute top-2 left-2 z-[3] flex flex-col gap-1">
          {listing.prime && (
            <div className="flex items-center gap-0.5 px-1 py-0.5"
              style={{ background: "rgba(255,215,0,0.15)", border: "1px solid rgba(255,215,0,0.4)" }}>
              <Star size={7} fill="#ffd700" color="#ffd700" />
              <span className="font-mono text-[0.48rem] tracking-[1px] uppercase" style={{ color: "#ffd700" }}>Prime</span>
            </div>
          )}
          <ExpiryBadge expiresAt={listing.expiresAt} durationHours={listing.durationHours} />
        </div>
        <span className="absolute top-2 right-2 font-mono text-[0.58rem] tracking-[1.5px] uppercase px-1.5 py-0.5 z-[3]"
          style={{ background: `${rs.color}20`, border: `1px solid ${rs.border}`, color: rs.color }}>
          {listing.rarity}
        </span>
        <span className="absolute bottom-1.5 right-2 font-mono text-[0.52rem] tracking-[1px] text-isle-text3 z-[3]">
          LVL {listing.level}
        </span>
      </div>
      <div className="px-3 py-3 relative z-[2]">
        <div className="mb-0.5">
          <h4 className="font-heading text-[0.95rem] tracking-[1.5px]" style={{ color: rs.color }}>
            {listing.dinoName ?? listing.species}
          </h4>
          {listing.dinoName && <p className="font-mono text-[0.56rem] text-isle-text3">{listing.species}</p>}
        </div>
        {/* Growth + mutations row */}
        <div className="flex items-center gap-2 mb-2">
          <div className="flex items-center gap-1 flex-1">
            <div className="h-0.5 flex-1 bg-white/10">
              <div className="h-full" style={{ width: `${listing.growth}%`, background: "#5aaa30" }} />
            </div>
            <span className="font-mono text-[0.52rem]" style={{ color: "#5aaa30" }}>{listing.growth}%</span>
          </div>
          {listing.mutations > 0 && (
            <span className="font-mono text-[0.52rem] px-1 py-0.5"
              style={{ background: "rgba(147,51,234,0.1)", border: "1px solid rgba(147,51,234,0.2)", color: "#a855f7" }}>
              {listing.mutations}M
            </span>
          )}
        </div>
        <div className="pt-2" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="flex items-center justify-between gap-1">
            <div className="flex-1 flex items-center gap-1.5 px-2 py-1.5"
              style={{ background: `${rs.color}10`, border: `1px solid ${rs.color}25` }}>
              <FragmentIcon size={9} color={rs.color} />
              <span className="font-mono text-[0.88rem] font-bold leading-none" style={{ color: rs.color }}>
                {listing.price.toLocaleString()}
              </span>
            </div>
            {listing.prime && (
              <div className="px-2 py-1.5 flex items-center gap-1"
                style={{ background: "rgba(255,215,0,0.12)", border: "1px solid rgba(255,215,0,0.35)" }}>
                <Star size={7} fill="#ffd700" color="#ffd700" />
                <span className="font-mono text-[0.48rem] tracking-[1.5px] uppercase" style={{ color: "#ffd700" }}>Prime</span>
              </div>
            )}
            {!isOwn && (
              <button
                onClick={e => { e.stopPropagation(); onToggleFav(listing.id); }}
                className="p-1.5 transition-colors flex-shrink-0"
                title={isFav ? "Remove from watchlist" : "Add to watchlist"}>
                <Heart size={11} fill={isFav ? "#ff4d6d" : "none"} style={{ color: isFav ? "#ff4d6d" : "rgba(255,255,255,0.2)" }} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ListingDetailModal({ listing, onClose, onBuy, buying }: {
  listing: Listing; onClose: () => void; onBuy: () => void; buying: boolean;
}) {
  const rs = RARITY_META[listing.rarity];
  const Silhouette = SPECIES_SILHOUETTE[listing.species];
  const { user } = useAuthStore();
  const canAfford = (user?.fragments ?? 0) >= listing.price;
  const [salesData, setSalesData] = useState<RecentSales | null>(null);

  useEffect(() => {
    marketplaceApi.recentSales(listing.species, listing.rarity).then(setSalesData).catch(() => {});
  }, [listing.species, listing.rarity]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/75" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm"
        style={{
          clipPath: "polygon(0 0,calc(100% - 24px) 0,100% 24px,100% 100%,24px 100%,0 calc(100% - 24px))",
          background: "#0d0d0d", border: `1px solid ${rs.border}`, boxShadow: rs.glow,
        }}>
        <button onClick={onClose} className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 z-10"><X size={16} /></button>

        {/* Silhouette header */}
        <div className="relative h-40 flex items-end justify-center overflow-hidden"
          style={{ background: `radial-gradient(ellipse at 50% 80%, ${rs.color}10 0%, transparent 60%)` }}>
          {Silhouette && (
            <Silhouette fill={rs.color} opacity={listing.rarity === "legendary" ? 0.9 : 0.75}
              className="w-full h-full px-10 py-4 object-contain" />
          )}
          {listing.prime && (
            <div className="absolute top-4 left-4 flex items-center gap-1 px-2 py-0.5"
              style={{ background: "rgba(255,215,0,0.15)", border: "1px solid rgba(255,215,0,0.4)" }}>
              <Star size={9} fill="#ffd700" color="#ffd700" />
              <span className="font-mono text-[0.58rem] uppercase" style={{ color: "#ffd700" }}>Prime</span>
            </div>
          )}
          <div className="absolute bottom-3 right-4">
            <ExpiryBadge expiresAt={listing.expiresAt} durationHours={listing.durationHours} />
          </div>
        </div>

        <div className="px-6 py-4">
          <div className="mb-1">
            <h3 className="font-heading text-[1.5rem] tracking-[2px]" style={{ color: rs.color }}>
              {listing.dinoName ?? listing.species}
            </h3>
            {listing.dinoName && <p className="font-mono text-[0.68rem] text-isle-text3">{listing.species}</p>}
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            <span className="font-mono text-[0.64rem] tracking-[1px] uppercase px-2 py-0.5"
              style={{ background: `${rs.color}15`, color: rs.color }}>{listing.rarity}</span>
            <span className="font-mono text-[0.64rem] text-isle-text3 py-0.5">Level {listing.level}</span>
            {listing.mutations > 0 && (
              <span className="font-mono text-[0.64rem] px-2 py-0.5"
                style={{ background: "rgba(147,51,234,0.1)", border: "1px solid rgba(147,51,234,0.2)", color: "#a855f7" }}>
                {listing.mutations} Mutations
              </span>
            )}
          </div>

          {/* Growth bar */}
          <div className="mb-4">
            <div className="flex justify-between mb-1">
              <span className="font-mono text-[0.64rem] uppercase text-isle-text3">Growth</span>
              <span className="font-mono text-[0.64rem]" style={{ color: "#5aaa30" }}>{listing.growth}%</span>
            </div>
            <div className="h-1.5 w-full bg-white/10">
              <div className="h-full" style={{ width: `${listing.growth}%`, background: "#5aaa30", boxShadow: "0 0 8px rgba(90,170,48,0.4)" }} />
            </div>
          </div>

          {/* Price history */}
          {salesData && salesData.count > 0 && (
            <div className="mb-4 p-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3">Price History</span>
                <span className="font-mono text-[0.62rem] text-isle-text3 opacity-50">{salesData.count} sale{salesData.count !== 1 ? "s" : ""}</span>
              </div>
              {salesData.history && salesData.history.length > 1 && (
                <div className="h-14 mb-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesData.history} margin={{ top: 2, right: 0, left: 0, bottom: 2 }}>
                      <defs>
                        <linearGradient id={`grad-${listing.rarity}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={rs.color} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={rs.color} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <YAxis domain={["auto", "auto"]} hide />
                      <Tooltip
                        contentStyle={{ background: "#111", border: `1px solid ${rs.color}40`, borderRadius: 0, fontSize: "0.65rem", fontFamily: "monospace" }}
                        itemStyle={{ color: rs.color }}
                        formatter={(v: number) => [v.toLocaleString() + " frags", ""]}
                        labelFormatter={() => ""}
                      />
                      <Area type="monotone" dataKey="price" stroke={rs.color} strokeWidth={1.5}
                        fill={`url(#grad-${listing.rarity})`} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Avg", value: salesData.avg },
                  { label: "Low", value: salesData.min },
                  { label: "High", value: salesData.max },
                ].map(({ label, value }) => (
                  <div key={label} className="text-center">
                    <p className="font-mono text-[0.56rem] uppercase text-isle-text3 mb-0.5">{label}</p>
                    <p className="font-mono text-[0.72rem] font-bold" style={{ color: rs.color }}>{value?.toLocaleString() ?? "—"}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 mb-1">
            <span className="font-mono text-[0.68rem] text-isle-text3">by</span>
            <Link to={`/profile/${listing.seller}`} onClick={onClose}
              className="font-mono text-[0.68rem] text-isle-text2 hover:text-isle-green transition-colors">{listing.seller}</Link>
          </div>

          <div className="flex items-center justify-between my-4 py-4"
            style={{ borderTop: "1px solid rgba(255,255,255,0.08)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            <div>
              <span className="font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-text3 block">Total Cost</span>
              {!canAfford && <span className="font-mono text-[0.62rem] text-red-400 mt-0.5 block">Insufficient Fossils</span>}
            </div>
            <div className="flex items-center gap-2">
              <FragmentIcon size={14} color={rs.color} />
              <span className="font-heading text-[1.4rem]" style={{ color: rs.color }}>{listing.price.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={onClose}
              className="flex-1 py-2.5 font-mono text-[0.76rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 hover:border-white/20 transition-colors">
              Cancel
            </button>
            <button onClick={canAfford && !buying ? onBuy : undefined} disabled={!canAfford || buying}
              className="flex-1 py-2.5 font-mono text-[0.76rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ background: rs.color }}>
              {buying ? "..." : <><ShoppingCart size={12} />Buy</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MyListingCard({ listing, onCancel, canceling }: {
  listing: MyListing; onCancel: (id: string) => void; canceling: boolean;
}) {
  const rs = RARITY_META[listing.rarity];
  const Silhouette = SPECIES_SILHOUETTE[listing.species];
  return (
    <div className="relative overflow-hidden flex gap-4 p-4"
      style={{
        clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)",
        background: rs.bg, border: `1px solid ${rs.border}`,
      }}>
      <div className="relative w-20 h-16 flex-shrink-0 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse, ${rs.color}15 0%, transparent 70%)` }} />
        {Silhouette ? (
          <Silhouette fill={rs.color} opacity={0.7} className="w-full h-full object-contain p-1" />
        ) : (
          <div className="w-10 h-10 opacity-20" style={{ background: rs.color }} />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-heading text-[0.95rem] tracking-[1.5px]" style={{ color: rs.color }}>
              {listing.dinoName ?? listing.species}
            </p>
            {listing.dinoName && <p className="font-mono text-[0.56rem] text-isle-text3">{listing.species}</p>}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {listing.prime && <Star size={10} fill="#ffd700" color="#ffd700" />}
            <button onClick={() => onCancel(listing.id)} disabled={canceling}
              className="p-1.5 border border-red-500/20 text-red-500/50 hover:text-red-400 hover:border-red-400/40 transition-colors disabled:opacity-30">
              {canceling ? "..." : <Trash2 size={11} />}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
          <span className="font-mono text-[0.62rem] text-isle-text3">LVL {listing.level}</span>
          <span className="font-mono text-[0.62rem] capitalize" style={{ color: rs.color }}>{listing.rarity}</span>
          {listing.mutations > 0 && (
            <span className="font-mono text-[0.62rem]" style={{ color: "#a855f7" }}>{listing.mutations} mut</span>
          )}
          <span className="font-mono text-[0.62rem]" style={{ color: "#5aaa30" }}>{listing.growth}% growth</span>
        </div>
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-1.5">
            <FragmentIcon size={9} color={rs.color} />
            <span className="font-mono text-[0.85rem] font-bold" style={{ color: rs.color }}>{listing.price.toLocaleString()}</span>
          </div>
          {listing.expiresAt && (
            <ExpiryBadge expiresAt={listing.expiresAt} durationHours={listing.durationHours} />
          )}
        </div>
      </div>
    </div>
  );
}

interface PriceAlert {
  id: string;
  species: string;
  rarity: Rarity | "all";
  maxPrice: number;
}

function loadAlerts(): PriceAlert[] {
  try { return JSON.parse(localStorage.getItem("mp_alerts") ?? "[]"); } catch { return []; }
}
function saveAlerts(alerts: PriceAlert[]) {
  localStorage.setItem("mp_alerts", JSON.stringify(alerts));
}

function AlertsModal({ onClose, listings }: { onClose: () => void; listings: Listing[] }) {
  const [alerts, setAlerts] = useState<PriceAlert[]>(loadAlerts);
  const [newSpecies, setNewSpecies]   = useState("All");
  const [newRarity, setNewRarity]     = useState<Rarity | "all">("all");
  const [newMaxPrice, setNewMaxPrice] = useState("");

  function addAlert() {
    const maxP = Number(newMaxPrice);
    if (!maxP || maxP <= 0) return;
    const alert: PriceAlert = {
      id: Date.now().toString(),
      species: newSpecies,
      rarity: newRarity,
      maxPrice: maxP,
    };
    const next = [alert, ...alerts];
    setAlerts(next);
    saveAlerts(next);
    setNewMaxPrice("");
  }

  function removeAlert(id: string) {
    const next = alerts.filter(a => a.id !== id);
    setAlerts(next);
    saveAlerts(next);
  }

  function getMatchCount(alert: PriceAlert) {
    return listings.filter(l => {
      const speciesOk = alert.species === "All" || l.species === alert.species;
      const rarityOk  = alert.rarity  === "all" || l.rarity  === alert.rarity;
      return speciesOk && rarityOk && l.price <= alert.maxPrice;
    }).length;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/80" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md"
        style={{
          clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,20px 100%,0 calc(100% - 20px))",
          background: "#0d0d0d",
          border: "1px solid rgba(0,229,255,0.2)",
          boxShadow: "0 0 40px rgba(0,229,255,0.06)",
        }}>
        <button onClick={onClose} className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 z-10"><X size={16} /></button>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-5">
            <BellRing size={16} style={{ color: "#00e5ff" }} />
            <div>
              <h3 className="font-heading tracking-[2px] text-[1.1rem]" style={{ color: "#00e5ff" }}>Price Alerts</h3>
              <p className="font-mono text-[0.62rem] text-isle-text3">Get notified when listings match your criteria</p>
            </div>
          </div>

          {/* Add new alert */}
          <div className="mb-5 p-4" style={{ background: "rgba(0,229,255,0.04)", border: "1px solid rgba(0,229,255,0.12)" }}>
            <p className="font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 mb-3">New Alert</p>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div>
                <label className="font-mono text-[0.58rem] uppercase text-isle-text3 block mb-1">Species</label>
                <select value={newSpecies} onChange={e => setNewSpecies(e.target.value)}
                  className="w-full bg-black/60 border border-white/10 px-2 py-1.5 font-mono text-[0.72rem] text-isle-text1 outline-none">
                  {["All", ...ALL_SPECIES].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="font-mono text-[0.58rem] uppercase text-isle-text3 block mb-1">Rarity</label>
                <select value={newRarity} onChange={e => setNewRarity(e.target.value as Rarity | "all")}
                  className="w-full bg-black/60 border border-white/10 px-2 py-1.5 font-mono text-[0.72rem] text-isle-text1 outline-none">
                  <option value="all">Any</option>
                  <option value="common">Common</option>
                  <option value="rare">Rare</option>
                  <option value="legendary">Legendary</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="font-mono text-[0.58rem] uppercase text-isle-text3 block mb-1">Max Price</label>
                <input value={newMaxPrice} onChange={e => setNewMaxPrice(e.target.value)} placeholder="e.g. 50000"
                  type="number" min={1}
                  className="w-full bg-black/60 border border-white/10 px-2 py-1.5 font-mono text-[0.72rem] text-isle-text1 outline-none focus:border-isle-green/30"
                  onKeyDown={e => e.key === "Enter" && addAlert()} />
              </div>
              <button onClick={addAlert} disabled={!newMaxPrice || Number(newMaxPrice) <= 0}
                className="self-end flex items-center gap-1.5 px-4 py-1.5 font-mono text-[0.7rem] tracking-[1.5px] uppercase font-bold text-black transition-all hover:brightness-110 disabled:opacity-30 disabled:cursor-not-allowed"
                style={{ background: "#00e5ff" }}>
                <Plus size={11} /> Add
              </button>
            </div>
          </div>

          {/* Existing alerts */}
          {alerts.length === 0 ? (
            <div className="text-center py-6">
              <Bell size={20} className="mx-auto mb-2 opacity-20 text-isle-text3" />
              <p className="font-mono text-[0.7rem] text-isle-text3 opacity-50">No alerts set yet</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
              {alerts.map(alert => {
                const matches = getMatchCount(alert);
                const rc = alert.rarity !== "all" ? RARITY_META[alert.rarity].color : "#aaa";
                return (
                  <div key={alert.id} className="flex items-center gap-3 p-3"
                    style={{ background: matches > 0 ? "rgba(0,229,255,0.07)" : "rgba(255,255,255,0.02)", border: `1px solid ${matches > 0 ? "rgba(0,229,255,0.25)" : "rgba(255,255,255,0.07)"}` }}>
                    <div className="flex-1 min-w-0">
                      <p className="font-mono text-[0.75rem] font-bold" style={{ color: rc }}>
                        {alert.species === "All" ? "Any Species" : alert.species}
                        {alert.rarity !== "all" && <span className="ml-2 opacity-60">{alert.rarity}</span>}
                      </p>
                      <p className="font-mono text-[0.62rem] text-isle-text3">
                        max <span className="text-isle-text2">{alert.maxPrice.toLocaleString()}</span> frags
                        {matches > 0 && (
                          <span className="ml-2 font-bold" style={{ color: "#00e5ff" }}>· {matches} match{matches !== 1 ? "es" : ""} now!</span>
                        )}
                      </p>
                    </div>
                    <button onClick={() => removeAlert(alert.id)} className="text-isle-text3 hover:text-isle-red transition-colors flex-shrink-0">
                      <Trash2 size={11} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Countdown hook ────────────────────────────────────────────────────────────
function useCountdown(endsAt: string) {
  const [diff, setDiff] = useState(() => new Date(endsAt).getTime() - Date.now());
  useEffect(() => {
    const id = setInterval(() => setDiff(new Date(endsAt).getTime() - Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  if (diff <= 0) return "Ended";
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h > 0)   return `${h}h ${m}m`;
  return `${m}m ${s}s`;
}

// ── Auction Card ──────────────────────────────────────────────────────────────
function AuctionCard({ auction, onClick }: { auction: Auction; onClick: () => void }) {
  const rs = RARITY_META[auction.rarity];
  const Silhouette = SPECIES_SILHOUETTE[auction.species];
  const countdown = useCountdown(auction.endsAt);
  const isUrgent = new Date(auction.endsAt).getTime() - Date.now() < 3 * 3600000;
  const currentPrice = auction.currentBid ?? auction.startPrice;

  return (
    <div onClick={onClick}
      className="relative overflow-hidden group transition-all duration-300 hover:-translate-y-1 cursor-pointer"
      style={{
        clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
        background: rs.bg, border: `1px solid ${rs.border}`, boxShadow: rs.glow,
      }}>
      {/* Auction glow overlay */}
      <div className="absolute inset-0 z-[1] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `radial-gradient(ellipse 60% 40% at 50% 0%, ${rs.color}08 0%, transparent 70%)` }} />

      <div className="relative h-[110px] flex items-end justify-center overflow-hidden">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4/5 h-4 rounded-full blur-md"
          style={{ background: `radial-gradient(ellipse, ${rs.color}25 0%, transparent 70%)` }} />
        {Silhouette && (
          <Silhouette fill={rs.color} opacity={auction.rarity === "legendary" ? 0.9 : auction.rarity === "rare" ? 0.8 : 0.5}
            className="w-full h-full px-4 py-3 object-contain relative z-[2]" />
        )}
        <div className="absolute top-2 left-2 z-[3] flex flex-col gap-1">
          {auction.prime && (
            <div className="flex items-center gap-0.5 px-1 py-0.5"
              style={{ background: "rgba(255,215,0,0.15)", border: "1px solid rgba(255,215,0,0.4)" }}>
              <Star size={7} fill="#ffd700" color="#ffd700" />
              <span className="font-mono text-[0.48rem] tracking-[1px] uppercase" style={{ color: "#ffd700" }}>Prime</span>
            </div>
          )}
          <div className="flex items-center gap-0.5 px-1 py-0.5"
            style={{ background: isUrgent ? "rgba(255,68,68,0.15)" : "rgba(0,0,0,0.4)", border: `1px solid ${isUrgent ? "rgba(255,68,68,0.4)" : "rgba(255,255,255,0.1)"}` }}>
            <Timer size={7} style={{ color: isUrgent ? "#ff4444" : "rgba(255,255,255,0.4)" }} />
            <span className="font-mono text-[0.48rem]" style={{ color: isUrgent ? "#ff4444" : "rgba(255,255,255,0.4)" }}>{countdown}</span>
          </div>
        </div>
        <span className="absolute top-2 right-2 font-mono text-[0.58rem] tracking-[1.5px] uppercase px-1.5 py-0.5 z-[3]"
          style={{ background: `${rs.color}20`, border: `1px solid ${rs.border}`, color: rs.color }}>
          {auction.rarity}
        </span>
        <span className="absolute bottom-1.5 right-2 font-mono text-[0.52rem] tracking-[1px] text-isle-text3 z-[3]">
          LVL {auction.level}
        </span>
      </div>

      <div className="px-3 py-3 relative z-[2]">
        <h4 className="font-heading text-[0.9rem] tracking-[1.5px] mb-1" style={{ color: rs.color }}>
          {auction.dinoName ?? auction.species}
        </h4>
        {auction.dinoName && <p className="font-mono text-[0.56rem] text-isle-text3 mb-1">{auction.species}</p>}

        <div className="flex items-center gap-2 mb-2">
          <div className="flex items-center gap-1 flex-1">
            <div className="h-0.5 flex-1 bg-white/10">
              <div className="h-full" style={{ width: `${auction.growth}%`, background: "#5aaa30" }} />
            </div>
            <span className="font-mono text-[0.52rem]" style={{ color: "#5aaa30" }}>{auction.growth}%</span>
          </div>
          {auction.mutations > 0 && (
            <span className="font-mono text-[0.52rem] px-1 py-0.5"
              style={{ background: "rgba(147,51,234,0.1)", border: "1px solid rgba(147,51,234,0.2)", color: "#a855f7" }}>
              {auction.mutations}M
            </span>
          )}
        </div>

        <div className="pt-2" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="flex items-center justify-between gap-1">
            <div>
              <p className="font-mono text-[0.52rem] text-isle-text3 leading-none mb-0.5">
                {auction.bidCount > 0 ? `${auction.bidCount} bid${auction.bidCount !== 1 ? "s" : ""}` : "No bids"}
              </p>
              <div className="flex items-center gap-1">
                <FragmentIcon size={9} color={rs.color} />
                <span className="font-mono text-[0.85rem] font-bold leading-none" style={{ color: rs.color }}>
                  {currentPrice.toLocaleString()}
                </span>
              </div>
            </div>
            {auction.buyoutPrice && (
              <div className="px-2 py-1 flex items-center gap-1"
                style={{ background: "rgba(90,170,48,0.1)", border: "1px solid rgba(90,170,48,0.3)" }}>
                <Zap size={8} style={{ color: "#5aaa30" }} />
                <span className="font-mono text-[0.52rem] text-isle-green">{auction.buyoutPrice.toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Auction Detail Modal ──────────────────────────────────────────────────────
function AuctionDetailModal({ auction: initialAuction, onClose, onBid }: {
  auction: Auction; onClose: () => void;
  onBid: (id: string, amount: number, buyout?: boolean) => Promise<void>;
}) {
  const { user, updateProfile } = useAuthStore();
  const [auction, setAuction] = useState(initialAuction);
  const [bidInput, setBidInput] = useState("");
  const [bidding, setBidding] = useState(false);
  const countdown = useCountdown(auction.endsAt);
  const rs = RARITY_META[auction.rarity];
  const Silhouette = SPECIES_SILHOUETTE[auction.species];

  const currentPrice = auction.currentBid ?? auction.startPrice;
  const minBid = auction.currentBid ? auction.currentBid + 100 : auction.startPrice;
  const canAffordBid  = (user?.fragments ?? 0) >= Number(bidInput);
  const canAffordBuyout = auction.buyoutPrice ? (user?.fragments ?? 0) >= auction.buyoutPrice : false;
  const isOwn = auction.sellerId === user?.id;
  const isEnded = countdown === "Ended";

  async function placeBid(buyout = false) {
    const amount = buyout ? (auction.buyoutPrice ?? 0) : Number(bidInput);
    if (!amount) return;
    setBidding(true);
    try {
      await onBid(auction.id, amount, buyout);
      setAuction(prev => ({
        ...prev,
        currentBid: amount,
        currentBidder: user?.username ?? null,
        bidCount: prev.bidCount + 1,
        ...(buyout ? { status: "ended" as const } : {}),
      }));
      setBidInput("");
      if (buyout) { toast.success("Buyout successful! Check your storage."); onClose(); }
      else toast.success("Bid placed!");
    } catch (err: any) {
      const msg = err?.message ?? "";
      if (msg === "bid_too_low")     toast.error(`Minimum bid is ${minBid.toLocaleString()} Fossils.`);
      else if (msg === "insufficient_fragments") toast.error("Not enough Fossils.");
      else if (msg === "cannot_bid_own") toast.error("You can't bid on your own auction.");
      else if (msg === "auction_expired") toast.error("This auction has ended.");
      else toast.error("Failed to place bid.");
    } finally {
      setBidding(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/75" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm"
        style={{
          clipPath: "polygon(0 0,calc(100% - 24px) 0,100% 24px,100% 100%,24px 100%,0 calc(100% - 24px))",
          background: "#0d0d0d", border: `1px solid ${rs.border}`, boxShadow: rs.glow,
        }}>
        <button onClick={onClose} className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 z-10"><X size={16} /></button>

        <div className="relative h-36 flex items-end justify-center overflow-hidden"
          style={{ background: `radial-gradient(ellipse at 50% 80%, ${rs.color}10 0%, transparent 60%)` }}>
          {Silhouette && (
            <Silhouette fill={rs.color} opacity={auction.rarity === "legendary" ? 0.9 : 0.75}
              className="w-full h-full px-10 py-4 object-contain" />
          )}
          {/* Countdown banner */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1"
            style={{ background: "rgba(0,0,0,0.7)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <Timer size={10} style={{ color: countdown === "Ended" ? "#ff4444" : rs.color }} />
            <span className="font-mono text-[0.7rem] font-bold" style={{ color: countdown === "Ended" ? "#ff4444" : rs.color }}>
              {countdown}
            </span>
          </div>
        </div>

        <div className="px-6 py-4">
          <h3 className="font-heading text-[1.4rem] tracking-[2px] mb-1" style={{ color: rs.color }}>
            {auction.dinoName ?? auction.species}
          </h3>
          {auction.dinoName && <p className="font-mono text-[0.65rem] text-isle-text3 mb-3">{auction.species}</p>}

          <div className="flex flex-wrap gap-2 mb-4">
            <span className="font-mono text-[0.62rem] tracking-[1px] uppercase px-2 py-0.5"
              style={{ background: `${rs.color}15`, color: rs.color }}>{auction.rarity}</span>
            <span className="font-mono text-[0.62rem] text-isle-text3 py-0.5">Level {auction.level}</span>
            {auction.prime && <span className="font-mono text-[0.62rem] px-2 py-0.5" style={{ background: "rgba(255,215,0,0.1)", border: "1px solid rgba(255,215,0,0.3)", color: "#ffd700" }}>Prime</span>}
            {auction.mutations > 0 && <span className="font-mono text-[0.62rem] px-2 py-0.5" style={{ background: "rgba(147,51,234,0.1)", border: "1px solid rgba(147,51,234,0.2)", color: "#a855f7" }}>{auction.mutations} Mut</span>}
          </div>

          {/* Growth bar */}
          <div className="mb-4">
            <div className="flex justify-between mb-1">
              <span className="font-mono text-[0.62rem] uppercase text-isle-text3">Growth</span>
              <span className="font-mono text-[0.62rem]" style={{ color: "#5aaa30" }}>{auction.growth}%</span>
            </div>
            <div className="h-1.5 w-full bg-white/10">
              <div className="h-full transition-all" style={{ width: `${auction.growth}%`, background: "#5aaa30", boxShadow: "0 0 8px rgba(90,170,48,0.4)" }} />
            </div>
          </div>

          {/* Bid info */}
          <div className="mb-4 p-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="grid grid-cols-2 gap-3 mb-2">
              <div>
                <p className="font-mono text-[0.58rem] uppercase text-isle-text3 mb-0.5">Current Bid</p>
                <div className="flex items-center gap-1">
                  <FragmentIcon size={10} color={rs.color} />
                  <span className="font-mono text-[0.9rem] font-bold" style={{ color: rs.color }}>
                    {currentPrice.toLocaleString()}
                  </span>
                </div>
              </div>
              <div>
                <p className="font-mono text-[0.58rem] uppercase text-isle-text3 mb-0.5">Bids</p>
                <span className="font-mono text-[0.9rem] font-bold text-isle-text1">{auction.bidCount}</span>
              </div>
            </div>
            {auction.currentBidder && (
              <p className="font-mono text-[0.62rem] text-isle-text3">
                Leading: <Link to={`/profile/${auction.currentBidder}`} onClick={onClose}
                  className="text-isle-text2 hover:text-isle-green transition-colors">{auction.currentBidder}</Link>
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 mb-4">
            <span className="font-mono text-[0.65rem] text-isle-text3">Seller:</span>
            <Link to={`/profile/${auction.seller}`} onClick={onClose}
              className="font-mono text-[0.65rem] text-isle-text2 hover:text-isle-green transition-colors">{auction.seller}</Link>
          </div>

          {!isOwn && !isEnded && user && (
            <div className="space-y-2">
              {/* Manual bid */}
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type="number" min={minBid} step={100}
                    value={bidInput} onChange={e => setBidInput(e.target.value)}
                    placeholder={`Min ${minBid.toLocaleString()}`}
                    className="w-full bg-black/50 border border-white/10 pl-3 pr-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors"
                    style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }} />
                </div>
                <button
                  onClick={() => placeBid(false)}
                  disabled={bidding || !bidInput || Number(bidInput) < minBid || !canAffordBid}
                  className="px-4 py-2.5 font-mono text-[0.75rem] tracking-[1.5px] uppercase font-bold text-black transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                  style={{ background: rs.color, clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }}>
                  <Gavel size={12} />{bidding ? "..." : "Bid"}
                </button>
              </div>
              {!canAffordBid && bidInput && (
                <p className="font-mono text-[0.6rem] text-red-400">Insufficient Fossils</p>
              )}
              {/* Buyout */}
              {auction.buyoutPrice && (
                <button
                  onClick={() => placeBid(true)}
                  disabled={bidding || !canAffordBuyout}
                  className="w-full py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase font-bold text-isle-green border border-isle-green/30 hover:bg-isle-green/10 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                  <Zap size={12} />
                  Buyout — {auction.buyoutPrice.toLocaleString()} Fossils
                </button>
              )}
            </div>
          )}

          {isEnded && (
            <div className="text-center py-3">
              <p className="font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-text3">Auction Ended</p>
              {auction.currentBidder && (
                <p className="font-mono text-[0.65rem] text-isle-text3 mt-1">Won by <span className="text-isle-text1">{auction.currentBidder}</span></p>
              )}
            </div>
          )}

          {!user && (
            <p className="font-mono text-[0.72rem] text-isle-text3 text-center py-3">Log in to bid</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Create Auction Modal ──────────────────────────────────────────────────────
function CreateAuctionModal({ onClose, onCreated }: {
  onClose: () => void;
  onCreated: (a: Auction) => void;
}) {
  const { user, updateProfile } = useAuthStore();
  const [species,    setSpecies]    = useState("Allosaurus");
  const [rarity,     setRarity]     = useState<Rarity>("common");
  const [level,      setLevel]      = useState("50");
  const [startPrice, setStartPrice] = useState("");
  const [buyout,     setBuyout]     = useState("");
  const [duration,   setDuration]   = useState(24);
  const [growth,     setGrowth]     = useState("100");
  const [prime,      setPrime]      = useState(false);
  const [mutations,  setMutations]  = useState("0");
  const [dinoName,   setDinoName]   = useState("");
  const [creating,   setCreating]   = useState(false);

  const CREATION_FEE = 200;
  const MIN_PRICE: Record<Rarity, number> = { common: 500, rare: 2500, legendary: 10000 };

  async function handleCreate() {
    const sp = Number(startPrice);
    if (!sp || sp < MIN_PRICE[rarity]) return toast.error(`Min start price for ${rarity} is ${MIN_PRICE[rarity].toLocaleString()}`);
    if (buyout && Number(buyout) <= sp) return toast.error("Buyout must exceed start price");
    if ((user?.fragments ?? 0) < CREATION_FEE) return toast.error("Not enough Fossils for listing fee");
    setCreating(true);
    try {
      const res = await auctionsApi.create({
        species, rarity, level: Number(level), start_price: sp,
        buyout_price: buyout ? Number(buyout) : undefined,
        duration_hours: duration,
        growth: Number(growth), prime, mutations: Number(mutations),
        dino_name: dinoName || undefined,
      });
      updateProfile({ fragments: (user?.fragments ?? 0) - CREATION_FEE });
      onCreated(res);
      onClose();
      toast.success("Auction created!");
    } catch (err: any) {
      const msg = err?.message ?? "";
      if (msg === "insufficient_fragments") toast.error("Not enough Fossils.");
      else if (msg === "buyout_must_exceed_start") toast.error("Buyout must exceed start price.");
      else toast.error("Failed to create auction.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-4 overflow-y-auto">
      <div className="absolute inset-0 bg-black/80" onClick={() => { if (!creating) onClose(); }} />
      <div className="relative z-10 w-full max-w-md my-auto"
        style={{
          clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,20px 100%,0 calc(100% - 20px))",
          background: "#0d0d0d", border: "1px solid rgba(212,82,10,0.3)",
          boxShadow: "0 0 60px rgba(212,82,10,0.06)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg,#d4520a,#d4520a40 50%,transparent)" }} />
        <button onClick={onClose} disabled={creating} className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 z-10 disabled:opacity-40"><X size={16} /></button>
        <div className="p-6">
          <p className="font-mono text-[0.65rem] tracking-[4px] uppercase mb-1" style={{ color: "rgba(212,82,10,0.6)" }}>// New Auction</p>
          <h3 className="font-heading text-[1.3rem] tracking-[2px] text-isle-text1 mb-5">List for Auction</h3>

          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="col-span-2">
              <label className="font-mono text-[0.62rem] uppercase tracking-[2px] text-isle-text3 block mb-1">Species</label>
              <select value={species} onChange={e => setSpecies(e.target.value)}
                className="w-full bg-black/50 border border-white/10 px-3 py-2 font-mono text-[0.8rem] text-isle-text1 outline-none focus:border-isle-orange/30">
                {ALL_SPECIES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="font-mono text-[0.62rem] uppercase tracking-[2px] text-isle-text3 block mb-1">Rarity</label>
              <select value={rarity} onChange={e => setRarity(e.target.value as Rarity)}
                className="w-full bg-black/50 border border-white/10 px-3 py-2 font-mono text-[0.8rem] text-isle-text1 outline-none focus:border-isle-orange/30">
                <option value="common">Common</option>
                <option value="rare">Rare</option>
                <option value="legendary">Legendary</option>
              </select>
            </div>
            <div>
              <label className="font-mono text-[0.62rem] uppercase tracking-[2px] text-isle-text3 block mb-1">Level</label>
              <input type="number" min={1} max={100} value={level} onChange={e => setLevel(e.target.value)}
                className="w-full bg-black/50 border border-white/10 px-3 py-2 font-mono text-[0.8rem] text-isle-text1 outline-none focus:border-isle-orange/30" />
            </div>
            <div>
              <label className="font-mono text-[0.62rem] uppercase tracking-[2px] text-isle-text3 block mb-1">
                Start Price <span className="opacity-50">(min {MIN_PRICE[rarity].toLocaleString()})</span>
              </label>
              <input type="number" min={MIN_PRICE[rarity]} value={startPrice} onChange={e => setStartPrice(e.target.value)}
                placeholder="e.g. 5000"
                className="w-full bg-black/50 border border-white/10 px-3 py-2 font-mono text-[0.8rem] text-isle-text1 outline-none focus:border-isle-orange/30" />
            </div>
            <div>
              <label className="font-mono text-[0.62rem] uppercase tracking-[2px] text-isle-text3 block mb-1">
                Buyout Price <span className="opacity-50">(optional)</span>
              </label>
              <input type="number" value={buyout} onChange={e => setBuyout(e.target.value)}
                placeholder="Instant buy price"
                className="w-full bg-black/50 border border-white/10 px-3 py-2 font-mono text-[0.8rem] text-isle-text1 outline-none focus:border-isle-orange/30" />
            </div>
            <div>
              <label className="font-mono text-[0.62rem] uppercase tracking-[2px] text-isle-text3 block mb-1">Duration</label>
              <select value={duration} onChange={e => setDuration(Number(e.target.value))}
                className="w-full bg-black/50 border border-white/10 px-3 py-2 font-mono text-[0.8rem] text-isle-text1 outline-none focus:border-isle-orange/30">
                <option value={6}>6 hours</option>
                <option value={12}>12 hours</option>
                <option value={24}>24 hours</option>
                <option value={48}>48 hours</option>
              </select>
            </div>
            <div>
              <label className="font-mono text-[0.62rem] uppercase tracking-[2px] text-isle-text3 block mb-1">Growth %</label>
              <input type="number" min={0} max={100} value={growth} onChange={e => setGrowth(e.target.value)}
                className="w-full bg-black/50 border border-white/10 px-3 py-2 font-mono text-[0.8rem] text-isle-text1 outline-none focus:border-isle-orange/30" />
            </div>
            <div>
              <label className="font-mono text-[0.62rem] uppercase tracking-[2px] text-isle-text3 block mb-1">Mutations</label>
              <input type="number" min={0} max={20} value={mutations} onChange={e => setMutations(e.target.value)}
                className="w-full bg-black/50 border border-white/10 px-3 py-2 font-mono text-[0.8rem] text-isle-text1 outline-none focus:border-isle-orange/30" />
            </div>
            <div className="col-span-2">
              <label className="font-mono text-[0.62rem] uppercase tracking-[2px] text-isle-text3 block mb-1">
                Dino Name <span className="opacity-50">(optional)</span>
              </label>
              <input value={dinoName} onChange={e => setDinoName(e.target.value.slice(0, 32))}
                placeholder="Custom name"
                className="w-full bg-black/50 border border-white/10 px-3 py-2 font-mono text-[0.8rem] text-isle-text1 outline-none focus:border-isle-orange/30" />
            </div>
            <div className="col-span-2 flex items-center gap-3">
              <button onClick={() => setPrime(v => !v)}
                className="flex items-center gap-2 px-3 py-1.5 font-mono text-[0.7rem] tracking-[1px] uppercase transition-all"
                style={prime
                  ? { background: "rgba(255,215,0,0.12)", border: "1px solid rgba(255,215,0,0.4)", color: "#ffd700" }
                  : { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.3)" }}>
                <Star size={11} fill={prime ? "#ffd700" : "none"} color={prime ? "#ffd700" : "currentColor"} />
                Prime
              </button>
            </div>
          </div>

          <div className="py-3 mb-3" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[0.68rem] uppercase tracking-[2px] text-isle-text3">Listing Fee</span>
              <div className="flex items-center gap-1.5">
                <FragmentIcon size={10} color="#d4520a" />
                <span className="font-mono text-[0.88rem] font-bold" style={{ color: "#d4520a" }}>{CREATION_FEE.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={onClose} disabled={creating}
              className="flex-1 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 hover:border-white/20 transition-colors disabled:opacity-40">
              Cancel
            </button>
            <button onClick={handleCreate} disabled={creating}
              className="flex-1 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110 disabled:opacity-40 flex items-center justify-center gap-2"
              style={{ background: "#d4520a", clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))" }}>
              {creating ? "Creating..." : <><Gavel size={12} /> Start Auction</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MarketplacePage() {
  const { user, updateProfile } = useAuthStore();
  const { pushLocal } = useNotificationStore();

  const [tab, setTab]                             = useState<Tab>("browse");
  const [listings, setListings]                   = useState<Listing[]>([]);
  const [myListings, setMyListings]               = useState<MyListing[]>([]);
  const [loadingListings, setLoadingListings]     = useState(true);
  const [loadingMine, setLoadingMine]             = useState(false);
  const [search, setSearch]                       = useState("");
  const [species, setSpecies]                     = useState("All");
  const [rarity, setRarity]                       = useState<"all" | Rarity>("all");
  const [sort, setSort]                           = useState<SortKey>("newest");
  const [minPrice, setMinPrice]                   = useState("");
  const [maxPrice, setMaxPrice]                   = useState("");
  const [detailListing, setDetailListing]         = useState<Listing | null>(null);
  const [buying, setBuying]                       = useState(false);
  const [filtersOpen, setFiltersOpen]             = useState(false);
  const [showCreate, setShowCreate]               = useState(false);
  const [confirmCancelId, setConfirmCancelId]     = useState<string | null>(null);
  const [canceling, setCanceling]                 = useState(false);
  const [displayCount, setDisplayCount]           = useState(24);
  const sentinelRef                               = useRef<HTMLDivElement>(null);
  const [watchlist, setWatchlist]                 = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem("mp_watchlist") ?? "[]")); } catch { return new Set(); }
  });
  const [showAlerts, setShowAlerts]               = useState(false);
  const alertsCheckedRef                          = useRef(false);

  // Auctions state
  const [auctions,        setAuctions]        = useState<Auction[]>([]);
  const [loadingAuctions, setLoadingAuctions] = useState(false);
  const [detailAuction,   setDetailAuction]   = useState<Auction | null>(null);
  const [showCreateAuction, setShowCreateAuction] = useState(false);

  function toggleFav(id: string) {
    setWatchlist(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      localStorage.setItem("mp_watchlist", JSON.stringify([...next]));
      return next;
    });
  }

  const fetchListings = useCallback(() => {
    setLoadingListings(true);
    marketplaceApi.listings()
      .then(setListings)
      .catch(() => toast.error("Failed to load listings."))
      .finally(() => setLoadingListings(false));
  }, []);

  const fetchMine = useCallback(() => {
    setLoadingMine(true);
    marketplaceApi.mine()
      .then(setMyListings)
      .catch(() => toast.error("Failed to load your listings."))
      .finally(() => setLoadingMine(false));
  }, []);

  useEffect(() => { document.title = "Marketplace | The Pit"; }, []);

  const fetchAuctions = useCallback(() => {
    setLoadingAuctions(true);
    auctionsApi.list()
      .then(setAuctions)
      .catch(() => toast.error("Failed to load auctions."))
      .finally(() => setLoadingAuctions(false));
  }, []);

  useEffect(() => { if (tab === "auctions") fetchAuctions(); }, [tab, fetchAuctions]);

  async function handleBid(id: string, amount: number, buyout?: boolean) {
    const res = await auctionsApi.bid(id, amount, buyout);
    updateProfile({ fragments: res.balance });
    setAuctions(prev => prev.map(a => a.id === id
      ? { ...a, currentBid: res.bidAmount, currentBidder: user?.username ?? null, bidCount: a.bidCount + 1, ...(res.isBuyout ? { status: "ended" as const } : {}) }
      : a
    ));
  }
  useEffect(() => { fetchListings(); }, [fetchListings]);
  useEffect(() => { if (tab === "mine") fetchMine(); }, [tab, fetchMine]);
  useEffect(() => {
    if (tab !== "browse") return;
    const id = setInterval(fetchListings, 60_000);
    return () => clearInterval(id);
  }, [tab, fetchListings]);
  useEffect(() => { setDisplayCount(24); }, [search, species, rarity, sort, minPrice, maxPrice]);

  useEffect(() => {
    if (listings.length === 0 || alertsCheckedRef.current) return;
    alertsCheckedRef.current = true;
    const alerts = loadAlerts();
    for (const alert of alerts) {
      const matches = listings.filter(l => {
        const speciesOk = alert.species === "All" || l.species === alert.species;
        const rarityOk  = alert.rarity  === "all" || l.rarity  === alert.rarity;
        return speciesOk && rarityOk && l.price <= alert.maxPrice;
      });
      if (matches.length > 0) {
        const first = matches[0];
        toast(`Alert: ${first.species} ${first.rarity} at ${first.price.toLocaleString()} frags`, {
          duration: 6000,
          action: { label: "View", onClick: () => setDetailListing(first) },
        });
      }
    }
  }, [listings]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setDisplayCount(n => n + 24);
    }, { threshold: 0.1 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const filtered = listings
    .filter(l => species === "All" || l.species === species)
    .filter(l => rarity === "all" || l.rarity === rarity)
    .filter(l => !search || l.species.toLowerCase().includes(search.toLowerCase()) || l.seller.toLowerCase().includes(search.toLowerCase()) || (l.dinoName ?? "").toLowerCase().includes(search.toLowerCase()))
    .filter(l => !minPrice || l.price >= Number(minPrice))
    .filter(l => !maxPrice || l.price <= Number(maxPrice))
    .sort((a, b) => {
      if (sort === "price_asc")  return a.price - b.price;
      if (sort === "price_desc") return b.price - a.price;
      if (sort === "level_desc") return b.level - a.level;
      if (sort === "expiring")   return (a.expiresAt ? new Date(a.expiresAt).getTime() : Infinity) - (b.expiresAt ? new Date(b.expiresAt).getTime() : Infinity);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  async function handleBuy() {
    if (!detailListing) return;
    setBuying(true);
    try {
      const res = await marketplaceApi.buy(detailListing.id);
      updateProfile({ fragments: res.balance });
      setListings(prev => prev.filter(l => l.id !== detailListing.id));
      pushLocal({ id: `buy-${Date.now()}`, type: "sale", title: "Purchase Complete", body: `You bought ${detailListing.species} LVL ${detailListing.level} for ${detailListing.price.toLocaleString()} Fossils.`, href: "/storage", createdAt: new Date().toISOString() });
      toast.success(`${detailListing.species} purchased! Check your storage.`);
      setDetailListing(null);
    } catch (err: any) {
      const msg = err?.message;
      if (msg === "insufficient_fragments") toast.error("Not enough Fossils.");
      else if (msg === "listing_not_found")  toast.error("This listing is no longer available.");
      else toast.error("Purchase failed. Please try again.");
      fetchListings();
    } finally {
      setBuying(false);
    }
  }

  async function handleCancel() {
    if (!confirmCancelId) return;
    setCanceling(true);
    try {
      await marketplaceApi.cancel(confirmCancelId);
      setListings(prev => prev.filter(l => l.id !== confirmCancelId));
      setMyListings(prev => prev.filter(l => l.id !== confirmCancelId));
      toast.success("Listing cancelled.");
      setConfirmCancelId(null);
    } catch {
      toast.error("Failed to cancel listing.");
    } finally {
      setCanceling(false);
    }
  }

  function handleListingCreated(listing: Listing, feeCharged: number) {
    setListings(prev => [listing, ...prev]);
    if (myListings.length > 0 || tab === "mine") {
      const myL: MyListing = {
        id: listing.id, species: listing.species, rarity: listing.rarity,
        level: listing.level, price: listing.price, status: "active",
        createdAt: listing.createdAt, expiresAt: listing.expiresAt,
        durationHours: listing.durationHours, growth: listing.growth,
        prime: listing.prime, mutations: listing.mutations, dinoName: listing.dinoName,
      };
      setMyListings(prev => [myL, ...prev]);
    }
    updateProfile({ fragments: (user?.fragments ?? 0) - feeCharged });
  }

  const allSpecies = ["All", ...ALL_SPECIES];

  return (
    <AppLayout>
      {showAlerts && <AlertsModal onClose={() => setShowAlerts(false)} listings={listings} />}
      {showCreate && <CreateListingModal onClose={() => setShowCreate(false)} onCreated={handleListingCreated} />}
      {showCreateAuction && <CreateAuctionModal onClose={() => setShowCreateAuction(false)} onCreated={a => { setAuctions(prev => [a, ...prev]); }} />}
      {detailAuction && <AuctionDetailModal auction={detailAuction} onClose={() => setDetailAuction(null)} onBid={handleBid} />}
      {detailListing && (
        <ListingDetailModal
          listing={detailListing}
          onClose={() => setDetailListing(null)}
          onBuy={handleBuy}
          buying={buying}
        />
      )}
      {confirmCancelId && (
        <ConfirmModal
          title="Cancel Listing"
          description="This will remove your dino from the marketplace. You won't be charged any additional fees."
          confirmLabel="Cancel Listing"
          loading={canceling}
          onConfirm={handleCancel}
          onCancel={() => { if (!canceling) setConfirmCancelId(null); }}
        />
      )}

      {/* Header */}
      <div className="relative mb-6 overflow-hidden flex items-center justify-between flex-wrap gap-4 px-5 sm:px-7 py-5 sm:py-6" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(212,82,10,0.1) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(212,82,10,0.18)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #d4520a 0%, #e87a28 20%, rgba(212,82,10,0.15) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(212,82,10,0.45)",
        }} />
        <div>
          <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Trade Hub</p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Marketplace</h1>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            <TrendingUp size={13} style={{ color: "rgba(255,255,255,0.3)" }} />
            <span className="font-mono text-[0.72rem]" style={{ color: "rgba(255,255,255,0.3)" }}>{listings.length} active</span>
          </div>
          <button onClick={() => setShowAlerts(true)}
            className="p-2 border border-white/10 text-isle-text3 hover:text-isle-text1 transition-colors relative"
            title="Price Alerts">
            <Bell size={13} />
            {loadAlerts().length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full" style={{ background: "#00e5ff" }} />
            )}
          </button>
          <button onClick={fetchListings} className="p-2 border border-white/10 text-isle-text3 hover:text-isle-text1 transition-colors" title="Refresh">
            <RefreshCw size={13} className={loadingListings ? "animate-spin" : ""} />
          </button>
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110 flex-shrink-0"
            style={{ background: "#d4520a", clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))" }}>
            <Plus size={13} /> List Dino
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        {([["browse","Browse"], ["auctions","Auctions"], ["mine","My Listings"], ["watchlist","Watchlist"]] as [Tab, string][]).map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)}
            className={cn("px-5 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase transition-all",
              tab === t ? "text-isle-orange border-b-2 border-isle-orange" : "text-isle-text3 hover:text-isle-text1")}>
            {label}
            {t === "auctions" && auctions.length > 0 && (
              <span className="ml-2 font-mono text-[0.6rem] px-1.5 py-0.5 rounded-sm"
                style={{ background: "rgba(212,82,10,0.2)", color: "#e87a28" }}>{auctions.length}</span>
            )}
            {t === "mine" && myListings.length > 0 && (
              <span className="ml-2 font-mono text-[0.6rem] px-1.5 py-0.5 rounded-sm"
                style={{ background: "rgba(212,82,10,0.2)", color: "#e87a28" }}>{myListings.length}</span>
            )}
            {t === "watchlist" && watchlist.size > 0 && (
              <span className="ml-2 font-mono text-[0.6rem] px-1.5 py-0.5 rounded-sm"
                style={{ background: "rgba(255,77,109,0.15)", color: "#ff4d6d" }}>{watchlist.size}</span>
            )}
          </button>
        ))}
      </div>

      {/* Market stats strip */}
      {tab === "browse" && !loadingListings && listings.length > 0 && (
        <div className="flex items-center gap-5 mb-5 px-5 py-3 overflow-x-auto"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          {(["common", "rare", "legendary"] as Rarity[]).map(r => {
            const rs = RARITY_META[r];
            const group = listings.filter(l => l.rarity === r);
            if (group.length === 0) return null;
            const minP = Math.min(...group.map(l => l.price));
            const avgP = Math.round(group.reduce((s, l) => s + l.price, 0) / group.length);
            return (
              <div key={r} className="flex items-center gap-2.5 flex-shrink-0">
                <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: rs.color, boxShadow: `0 0 5px ${rs.color}` }} />
                <div>
                  <p className="font-mono text-[0.59rem] tracking-[2px] uppercase" style={{ color: rs.color }}>
                    {r} <span className="opacity-60">({group.length})</span>
                  </p>
                  <p className="font-mono text-[0.6rem] text-isle-text3">
                    floor <span style={{ color: rs.color }}>{minP.toLocaleString()}</span>
                    <span className="opacity-40"> · </span>avg <span className="text-isle-text2">{avgP.toLocaleString()}</span>
                  </p>
                </div>
              </div>
            );
          })}
          <div className="ml-auto flex-shrink-0 font-mono text-[0.6rem] tracking-[1px] text-isle-text3 opacity-50">
            {listings.length} total listings
          </div>
        </div>
      )}

      {tab === "browse" ? (
        <div className="flex gap-6">
          {/* Sidebar filters */}
          <aside className={cn("flex-shrink-0 w-52 transition-all duration-300", filtersOpen ? "block" : "hidden lg:block")}>
            <div className="p-4 sticky top-6" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <p className="font-mono text-[0.68rem] tracking-[3px] uppercase text-isle-text3 mb-4">Filters</p>

              <div className="mb-4">
                <label className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 block mb-2">Species</label>
                <select value={species} onChange={e => setSpecies(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 px-2 py-1.5 font-mono text-[0.75rem] text-isle-text1 outline-none focus:border-isle-green/30">
                  {allSpecies.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="mb-4">
                <label className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 block mb-2">Rarity</label>
                {(["all", "common", "rare", "legendary"] as const).map(r => (
                  <button key={r} onClick={() => setRarity(r)}
                    className={cn("w-full text-left px-2.5 py-1.5 font-mono text-[0.72rem] tracking-[1px] capitalize transition-colors duration-150",
                      rarity === r ? "text-isle-green bg-isle-green/10 border-l border-isle-green" : "text-isle-text3 hover:text-isle-text1")}>
                    {r === "all" ? "All Rarities" : r}
                  </button>
                ))}
              </div>

              <div>
                <label className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 block mb-2">Price Range</label>
                <div className="flex gap-2">
                  <input value={minPrice} onChange={e => setMinPrice(e.target.value)} placeholder="Min" type="number"
                    className="w-full bg-black/40 border border-white/10 px-2 py-1.5 font-mono text-[0.72rem] text-isle-text1 outline-none focus:border-isle-green/30" />
                  <input value={maxPrice} onChange={e => setMaxPrice(e.target.value)} placeholder="Max" type="number"
                    className="w-full bg-black/40 border border-white/10 px-2 py-1.5 font-mono text-[0.72rem] text-isle-text1 outline-none focus:border-isle-green/30" />
                </div>
              </div>
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            <div className="flex gap-3 mb-5 flex-wrap">
              <div className="flex-1 relative min-w-[200px]">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-isle-text3" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search species, name, or seller..."
                  className="w-full bg-black/40 border border-white/10 pl-8 pr-4 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <select value={sort} onChange={e => setSort(e.target.value as SortKey)}
                className="bg-black/40 border border-white/10 px-3 py-2.5 font-mono text-[0.78rem] text-isle-text2 outline-none cursor-pointer">
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <button onClick={() => setFiltersOpen(v => !v)}
                className="lg:hidden flex items-center gap-1.5 px-3 py-2.5 font-mono text-[0.72rem] tracking-[1px] uppercase transition-colors"
                style={filtersOpen
                  ? { background: "rgba(90,170,48,0.1)", border: "1px solid rgba(90,170,48,0.3)", color: "#5aaa30" }
                  : { background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.4)" }}>
                <SlidersHorizontal size={13} />
                <span className="hidden sm:inline">Filter</span>
              </button>
            </div>

            {loadingListings ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-20">
                <Zap size={28} className="mx-auto mb-4 opacity-20 text-isle-text3" />
                <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No listings match your filters</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filtered.slice(0, displayCount).map(l => (
                    <DinoCard
                      key={l.id}
                      listing={l}
                      onClick={() => setDetailListing(l)}
                      isOwn={l.sellerId === user?.id}
                      onCancel={setConfirmCancelId}
                      isFav={watchlist.has(l.id)}
                      onToggleFav={toggleFav}
                    />
                  ))}
                </div>
                {displayCount < filtered.length && (
                  <div ref={sentinelRef} className="py-8 flex items-center justify-center gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-isle-text3 opacity-30 animate-pulse" />
                    <span className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 opacity-40">
                      Loading more…
                    </span>
                    <div className="w-1.5 h-1.5 rounded-full bg-isle-text3 opacity-30 animate-pulse" />
                  </div>
                )}
                {displayCount >= filtered.length && filtered.length > 24 && (
                  <p className="font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 opacity-30 text-center py-6">
                    All {filtered.length} listings shown
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      ) : tab === "auctions" ? (
        /* Auctions tab */
        <div>
          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <div>
              <p className="font-mono text-[0.65rem] tracking-[4px] uppercase mb-0.5" style={{ color: "rgba(212,82,10,0.6)" }}>// Live Bidding</p>
              <p className="font-mono text-[0.75rem] text-isle-text3">
                {auctions.length} active auction{auctions.length !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={fetchAuctions} className="p-2 border border-white/10 text-isle-text3 hover:text-isle-text1 transition-colors" title="Refresh">
                <RefreshCw size={13} className={loadingAuctions ? "animate-spin" : ""} />
              </button>
              <button onClick={() => setShowCreateAuction(true)}
                className="flex items-center gap-2 px-4 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110"
                style={{ background: "#d4520a", clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))" }}>
                <Gavel size={13} /> Create Auction
              </button>
            </div>
          </div>

          {loadingAuctions ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : auctions.length === 0 ? (
            <div className="text-center py-24">
              <Gavel size={28} className="mx-auto mb-4 opacity-20 text-isle-text3" />
              <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3 mb-4">No active auctions</p>
              <button onClick={() => setShowCreateAuction(true)}
                className="font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-orange hover:brightness-110 transition-colors">
                + Start the first auction
              </button>
            </div>
          ) : (
            <>
              {/* Ending soonest banner */}
              {(() => {
                const soonest = [...auctions].sort((a, b) => new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime())[0];
                const diff = new Date(soonest.endsAt).getTime() - Date.now();
                if (diff > 3 * 3600000) return null;
                return (
                  <div className="flex items-center gap-3 p-3 mb-4"
                    style={{ background: "rgba(255,68,68,0.06)", border: "1px solid rgba(255,68,68,0.2)" }}>
                    <Timer size={13} style={{ color: "#ff4444", flexShrink: 0 }} />
                    <p className="font-mono text-[0.7rem] text-isle-text2">
                      <span style={{ color: "#ff4444" }}>Ending soon:</span> {soonest.dinoName ?? soonest.species} ({soonest.rarity})
                      — click to bid before time runs out
                    </p>
                  </div>
                );
              })()}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {auctions.map(a => (
                  <AuctionCard key={a.id} auction={a} onClick={() => setDetailAuction(a)} />
                ))}
              </div>
            </>
          )}
        </div>
      ) : tab === "mine" ? (
        /* My Listings tab */
        <div>
          {loadingMine ? (
            <div className="grid gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }} />
              ))}
            </div>
          ) : myListings.length === 0 ? (
            <div className="text-center py-24">
              <ShoppingCart size={28} className="mx-auto mb-4 opacity-20 text-isle-text3" />
              <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3 mb-4">No active listings</p>
              <button onClick={() => setShowCreate(true)}
                className="font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-orange hover:brightness-110 transition-colors">
                + Create your first listing
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {myListings.map(l => (
                <MyListingCard
                  key={l.id}
                  listing={l}
                  onCancel={setConfirmCancelId}
                  canceling={canceling && confirmCancelId === l.id}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Watchlist tab */
        <div>
          {watchlist.size === 0 ? (
            <div className="text-center py-24">
              <Heart size={28} className="mx-auto mb-4 opacity-20 text-isle-text3" />
              <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3 mb-2">Watchlist empty</p>
              <p className="font-mono text-[0.68rem] text-isle-text3 opacity-40">Click the ♥ on any listing to save it here</p>
            </div>
          ) : (() => {
            const favListings = listings.filter(l => watchlist.has(l.id));
            const stale = watchlist.size - favListings.length;
            return (
              <>
                {stale > 0 && (
                  <p className="font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 opacity-40 mb-4">
                    {stale} saved listing{stale !== 1 ? "s" : ""} no longer available
                  </p>
                )}
                {favListings.length === 0 ? (
                  <div className="text-center py-16">
                    <p className="font-mono text-[0.75rem] text-isle-text3 opacity-40">None of your saved listings are currently active</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                    {favListings.map(l => (
                      <DinoCard
                        key={l.id}
                        listing={l}
                        onClick={() => setDetailListing(l)}
                        isOwn={l.sellerId === user?.id}
                        onCancel={setConfirmCancelId}
                        isFav={true}
                        onToggleFav={toggleFav}
                      />
                    ))}
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}
    </AppLayout>
  );
}
