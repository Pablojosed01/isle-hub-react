import { useRef, useState, useEffect } from "react";
import { Check, ExternalLink, Heart, Unlink, Gem, Zap, Star, Loader2 } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuthStore } from "@/stores/authStore";
import { authApi } from "@/lib/api";
import { TierIcon } from "@/components/svg/DinoSVGs";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { toast } from "sonner";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

const TIERS = [
  {
    id: "lone_survivor" as const,
    label: "Lone Survivor",
    price: "$10",
    period: "/ month",
    color: "#4ade80",
    glow: "rgba(74,222,128,0.35)",
    shimmer: "rgba(74,222,128,0.12)",
    perks: [
      "Lone Survivor profile badge",
      "5,000 Fossils every month",
      "Lone Survivor Discord role",
      "Patreon-only Discord chat",
      "5 extra dino parking spaces",
      "Fast travel — 15,000 Fossils per trip",
    ],
  },
  {
    id: "pack_hunter" as const,
    label: "Pack Hunter",
    price: "$20",
    period: "/ month",
    color: "#fb923c",
    glow: "rgba(251,146,60,0.40)",
    shimmer: "rgba(251,146,60,0.13)",
    perks: [
      "Pack Hunter profile badge",
      "10,000 Fossils every month",
      "Fast travel — 10,000 Fossils per trip",
      "Pack Hunter Discord role",
      "Patreon-only Discord chat",
      "10 extra dino parking spaces",
      "Skin Creator access",
    ],
  },
  {
    id: "alpha" as const,
    label: "Alpha",
    price: "$40",
    period: "/ month",
    color: "#f43f5e",
    glow: "rgba(244,63,94,0.40)",
    shimmer: "rgba(244,63,94,0.13)",
    popular: true,
    perks: [
      "Alpha profile badge",
      "20,000 Fossils every month",
      "Fast travel — 5,000 Fossils per trip",
      "Alpha Discord role",
      "Patreon-only Discord chat",
      "20 extra dino parking spaces",
      "Skin Creator access",
      "Priority support from staff",
    ],
  },
  {
    id: "one_above_all" as const,
    label: "One Above All",
    price: "$60",
    period: "/ month",
    color: "#ffd700",
    glow: "rgba(255,215,0,0.45)",
    shimmer: "rgba(255,215,0,0.15)",
    perks: [
      "One Above All profile badge",
      "40,000 Fossils every month",
      "Free fast travel to all destinations",
      "One Above All Discord role",
      "Patreon-only Discord chat",
      "Unlimited dino parking spaces",
      "Skin Creator + exclusive Glitched skins",
      "Priority support from staff",
      "Bypass dino count limit",
      "Name highlighted in chat",
    ],
  },
];

const TIER_RANK: Record<string, number> = { none: 0, lone_survivor: 1, pack_hunter: 2, alpha: 3, one_above_all: 4 };

/* ── 3-D tilt card ─────────────────────────────────────────────────────────── */
function TierCard({ tier, isCurrent, isBelow }: { tier: typeof TIERS[0]; isCurrent: boolean; isBelow: boolean }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    const sh = sheenRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top)  / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${-y * 14}deg) rotateY(${x * 14}deg) translateZ(10px) scale(1.02)`;
    if (sh) {
      sh.style.background = `radial-gradient(circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, ${tier.shimmer} 0%, transparent 65%)`;
    }
  }

  function handleLeave() {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px) scale(1)";
    if (sheenRef.current) sheenRef.current.style.background = "transparent";
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { handleLeave(); setHovered(false); }}
      className="relative flex flex-col select-none"
      style={{
        transition: "transform 0.12s ease, box-shadow 0.3s ease",
        clipPath: "polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px))",
        background: isCurrent
          ? `linear-gradient(145deg, ${tier.color}18 0%, rgba(10,10,10,0.97) 60%)`
          : "linear-gradient(145deg, rgba(30,30,30,0.9) 0%, rgba(10,10,10,0.97) 100%)",
        border: `1px solid ${isCurrent ? tier.color : hovered ? `${tier.color}60` : `${tier.color}28`}`,
        boxShadow: hovered || isCurrent
          ? `0 0 0 1px ${tier.color}20, 0 8px 32px ${tier.glow}, 0 0 60px ${tier.color}10`
          : `0 4px 20px rgba(0,0,0,0.5)`,
        transformStyle: "preserve-3d",
      }}
    >
      {/* Mouse sheen overlay */}
      <div
        ref={sheenRef}
        className="absolute inset-0 pointer-events-none z-[1] transition-all duration-100"
        style={{ clipPath: "inherit" }}
      />

      {/* Top accent line */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none z-[2]"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${tier.color} 40%, ${tier.color} 60%, transparent 100%)`,
          opacity: hovered || isCurrent ? 1 : 0.4,
          transition: "opacity 0.3s",
        }}
      />

      {/* Corner badge */}
      {(tier.popular || isCurrent) && (
        <div
          className="absolute top-3 right-3 font-mono text-[0.6rem] tracking-[2px] uppercase px-2.5 py-1 z-[3] flex items-center gap-1"
          style={{
            background: `${tier.color}22`,
            color: tier.color,
            border: `1px solid ${tier.color}50`,
          }}
        >
          {isCurrent ? <><Check size={8} /> Current</> : <><Star size={8} /> Popular</>}
        </div>
      )}

      <div className="relative z-[2] p-7 flex-1">
        {/* Icon + header */}
        <div className="flex items-center gap-4 mb-6">
          <div
            className="relative flex items-center justify-center w-14 h-14 flex-shrink-0"
            style={{
              background: `${tier.color}12`,
              border: `1px solid ${tier.color}40`,
              clipPath: "polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)",
              boxShadow: hovered ? `0 0 20px ${tier.glow}` : "none",
              transition: "box-shadow 0.3s",
            }}
          >
            <TierIcon tier={tier.id} size={28} />
          </div>
          <div>
            <h3
              className="font-heading text-[1.6rem] tracking-[3px] leading-none mb-1"
              style={{ color: tier.color, textShadow: hovered ? `0 0 20px ${tier.glow}` : "none", transition: "text-shadow 0.3s" }}
            >
              {tier.label}
            </h3>
            <div className="flex items-baseline gap-1">
              <span className="font-heading text-[1.4rem]" style={{ color: tier.color }}>{tier.price}</span>
              <span className="font-mono text-[0.69rem] text-isle-text3">{tier.period}</span>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="mb-5 h-px" style={{ background: `linear-gradient(90deg, ${tier.color}30, transparent)` }} />

        {/* Perks */}
        <ul className="flex flex-col gap-3">
          {tier.perks.map(perk => (
            <li key={perk} className="flex items-start gap-3">
              <div
                className="flex-shrink-0 w-4 h-4 flex items-center justify-center mt-0.5"
                style={{ background: `${tier.color}15`, border: `1px solid ${tier.color}30` }}
              >
                <Check size={9} style={{ color: tier.color }} />
              </div>
              <span className="font-mono text-[0.78rem] leading-relaxed text-isle-text2">{perk}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* CTA */}
      <div className="relative z-[2] px-7 pb-7">
        {isCurrent ? (
          <div
            className="w-full py-3 text-center font-mono text-[0.75rem] tracking-[2.5px] uppercase flex items-center justify-center gap-2"
            style={{ color: tier.color, border: `1px solid ${tier.color}40`, background: `${tier.color}08` }}
          >
            <Gem size={11} /> Active Tier
          </div>
        ) : isBelow ? (
          <div className="w-full py-3 text-center font-mono text-[0.75rem] tracking-[2px] uppercase text-isle-text3 border border-white/[0.06]">
            Included
          </div>
        ) : (
          <a
            href="https://www.patreon.com/ThePitserver"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3.5 font-mono text-[0.78rem] tracking-[2.5px] uppercase font-bold transition-all duration-200 hover:brightness-115 hover:-translate-y-0.5 active:translate-y-0"
            style={{
              background: `linear-gradient(135deg, ${tier.color} 0%, ${tier.color}cc 100%)`,
              color: "#000",
              clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
              boxShadow: `0 4px 20px ${tier.glow}`,
              transform: "translateZ(0)",
            }}
          >
            <Zap size={12} />
            Pledge on Patreon
          </a>
        )}
      </div>
    </div>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────────── */
export default function PatreonPage() {
  const { user, updateProfile } = useAuthStore();
  const currentTier = user?.patreon_tier ?? "none";
  const isLinked    = !!user?.patreon_id;
  const currentRank = TIER_RANK[currentTier];

  useEffect(() => { document.title = "Patreon Tiers | The Pit"; }, []);

  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [unlinking, setUnlinking]         = useState(false);

  async function handleUnlink() {
    setUnlinking(true);
    try {
      await authApi.unlinkPatreon();
      updateProfile({ patreon_id: null, patreon_tier: "none" });
      toast.success("Patreon disconnected.");
    } catch {
      toast.error("Failed to disconnect Patreon.");
    } finally {
      setUnlinking(false);
      setConfirmUnlink(false);
    }
  }

  return (
    <AppLayout>
      {confirmUnlink && (
        <ConfirmModal
          title="Disconnect Patreon"
          description="Remove your Patreon link? Your tier will be reset to none. You can reconnect at any time."
          confirmLabel="Disconnect"
          loading={unlinking}
          onConfirm={handleUnlink}
          onCancel={() => setConfirmUnlink(false)}
        />
      )}
      {/* Page header */}
      <div className="mb-10 relative">
        <p className="font-mono text-[0.75rem] tracking-[5px] uppercase text-isle-green mb-2">
          // Support the Server
        </p>
        <h1 className="font-heading text-[2.8rem] tracking-[4px] uppercase text-isle-text1 mb-3">
          Patreon Tiers
        </h1>
        <p className="font-mono text-[0.9rem] text-isle-text3 leading-relaxed max-w-xl">
          Support The Pit server and unlock exclusive perks. Tiers sync automatically — link your Patreon once and benefits apply immediately.
        </p>
      </div>

      {/* Patreon link status bar */}
      <div
        className="mb-12 p-5 flex items-center justify-between flex-wrap gap-4 clip-card"
        style={{
          background: isLinked
            ? "linear-gradient(135deg, rgba(212,82,10,0.07) 0%, rgba(10,10,10,0) 100%)"
            : "rgba(255,255,255,0.02)",
          border: `1px solid ${isLinked ? "rgba(212,82,10,0.25)" : "rgba(255,255,255,0.08)"}`,
        }}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-10 h-10 flex items-center justify-center flex-shrink-0"
            style={{ background: isLinked ? "rgba(212,82,10,0.1)" : "rgba(255,255,255,0.04)", border: `1px solid ${isLinked ? "rgba(212,82,10,0.3)" : "rgba(255,255,255,0.08)"}` }}
          >
            <Heart size={16} style={{ color: isLinked ? "#d4520a" : "#555" }} />
          </div>
          <div>
            <p className="font-mono text-[0.81rem] tracking-[2px] uppercase" style={{ color: "var(--text-1)" }}>
              Patreon Account
            </p>
            <p className="font-mono text-[0.71rem] text-isle-text3 mt-0.5">
              {isLinked
                ? `Linked · Active tier: ${currentTier === "none" ? "No active pledge" : currentTier.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}`
                : "Not linked — connect your account to activate perks"}
            </p>
          </div>
        </div>
        {isLinked ? (
          <button
            disabled={unlinking}
            onClick={() => setConfirmUnlink(true)}
            className="flex items-center gap-2 px-4 py-2 font-mono text-[0.75rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 hover:text-isle-red hover:border-isle-red/30 transition-all disabled:opacity-40"
          >
            {unlinking ? <Loader2 size={12} className="animate-spin" /> : <Unlink size={12} />} Unlink
          </button>
        ) : (
          <a
            href={`${API_BASE}/auth/patreon`}
            className="flex items-center gap-2 px-6 py-3 font-mono text-[0.81rem] tracking-[2.5px] uppercase font-bold text-white clip-btn hover:brightness-110 transition-all hover:-translate-y-0.5"
            style={{ background: "linear-gradient(135deg, #f96854, #e05a42)", boxShadow: "0 0 20px rgba(249,104,84,0.4), 0 4px 16px rgba(249,104,84,0.2)" }}
          >
            <ExternalLink size={13} />
            Link Patreon Account
          </a>
        )}
      </div>

      {/* Tier grid */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-6" style={{ perspective: "1200px" }}>
        {TIERS.map(tier => (
          <TierCard
            key={tier.id}
            tier={tier}
            isCurrent={currentTier === tier.id}
            isBelow={TIER_RANK[tier.id] < currentRank}
          />
        ))}
      </div>

      <p className="font-mono text-[0.69rem] text-isle-text3 text-center mt-10 leading-relaxed opacity-60">
        Tiers are verified automatically via Patreon API. After pledging, unlink and re-link your account to refresh your tier.
      </p>
    </AppLayout>
  );
}
