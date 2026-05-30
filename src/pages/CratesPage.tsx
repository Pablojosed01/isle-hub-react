import { useState, useEffect, useRef } from "react";
import { Package, ChevronDown, ChevronUp, Clock, Loader2, Trophy, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import { useAuthStore } from "@/stores/authStore";
import { api } from "@/lib/api";
import { FragmentIcon } from "@/components/svg/DinoSVGs";
import { cn } from "@/lib/utils";

interface CrateDef {
  id: string;
  name: string;
  price: number;
  color: string;
  desc: string;
  odds: { label: string; rarity: "common" | "uncommon" | "rare" | "legendary"; weight: number }[];
}

interface OpenResult {
  reward: { type: string; amount: number; label: string; rarity: "common" | "uncommon" | "rare" | "legendary" };
  newBalance: number;
  crateName: string;
}

interface HistoryEntry {
  id: string;
  crate_id: string;
  reward_type: string;
  reward_amount: number;
  cost: number;
  created_at: string;
}

const RARITY_COLOR: Record<string, string> = {
  common: "#9ca3af",
  uncommon: "#4ade80",
  rare: "#818cf8",
  legendary: "#fbbf24",
};

const RARITY_GLOW: Record<string, string> = {
  common: "rgba(156,163,175,0.25)",
  uncommon: "rgba(74,222,128,0.35)",
  rare: "rgba(129,140,248,0.4)",
  legendary: "rgba(251,191,36,0.5)",
};

const CRATE_WEIGHTS_TOTAL: Record<string, number> = {
  common: 100, rare: 100, legendary: 100,
};

function pct(weight: number, crateId: string) {
  const total = CRATE_WEIGHTS_TOTAL[crateId] ?? 100;
  return ((weight / total) * 100).toFixed(1) + "%";
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// Particle system for reward reveal
function Particles({ color }: { color: string }) {
  const count = 18;
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {Array.from({ length: count }).map((_, i) => {
        const angle = (i / count) * 360;
        const dist  = 60 + Math.random() * 40;
        const dur   = 0.6 + Math.random() * 0.5;
        const delay = Math.random() * 0.2;
        const size  = 3 + Math.random() * 4;
        return (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              left: "50%", top: "50%",
              width: size, height: size,
              background: color,
              boxShadow: `0 0 6px ${color}`,
              animation: `crateParticle ${dur}s ease-out ${delay}s forwards`,
              "--angle": `${angle}deg`,
              "--dist": `${dist}px`,
            } as any}
          />
        );
      })}
    </div>
  );
}

export default function CratesPage() {
  const { user, updateProfile } = useAuthStore();
  const [crates, setCrates]   = useState<CrateDef[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [opening, setOpening] = useState<string | null>(null);
  const [result, setResult]   = useState<OpenResult | null>(null);
  const [oddsOpen, setOddsOpen] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const resultTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    document.title = "Crates | The Pit";
    api.get("/crates").then((r: any) => setCrates(r));
    loadHistory();
  }, []);

  function loadHistory() {
    api.get("/crates/history")
      .then((r: any) => setHistory(r))
      .catch(() => {});
  }

  async function openCrate(crateId: string) {
    if (opening) return;
    setOpening(crateId);
    setResult(null);
    setShowResult(false);
    try {
      const res: OpenResult = await api.post("/crates/open", { crateId });
      updateProfile({ fragments: res.newBalance });
      setResult(res);
      clearTimeout(resultTimer.current);
      setTimeout(() => setShowResult(true), 50);
      loadHistory();
    } catch (err: any) {
      const msg = err?.message ?? "";
      if (msg.includes("insufficient")) toast.error("Not enough Fossils.");
      else toast.error("Failed to open crate.");
    }
    setOpening(null);
  }

  const balance = user?.fragments ?? 0;

  return (
    <AppLayout>
      <style>{`
        @keyframes crateParticle {
          0% { transform: translate(-50%,-50%) rotate(var(--angle)) translateX(0) scale(1); opacity: 1; }
          100% { transform: translate(-50%,-50%) rotate(var(--angle)) translateX(var(--dist)) scale(0); opacity: 0; }
        }
        @keyframes crateReveal {
          0% { transform: scale(0.5) translateY(20px); opacity: 0; }
          60% { transform: scale(1.08) translateY(-4px); }
          100% { transform: scale(1) translateY(0); opacity: 1; }
        }
        @keyframes crateShake {
          0%,100% { transform: translateX(0); }
          20%,60% { transform: translateX(-3px); }
          40%,80% { transform: translateX(3px); }
        }
        @keyframes legendaryPulse {
          0%,100% { box-shadow: 0 0 20px rgba(251,191,36,0.4); }
          50% { box-shadow: 0 0 40px rgba(251,191,36,0.8), 0 0 80px rgba(251,191,36,0.3); }
        }
      `}</style>

      {/* Header */}
      <div className="relative mb-8 overflow-hidden px-7 py-6" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(130,80,200,0.12) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(130,80,200,0.18)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #818cf8 0%, rgba(129,140,248,0.4) 40%, transparent 100%)",
          boxShadow: "0 0 14px rgba(129,140,248,0.4)",
        }} />
        <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Loot</p>
        <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Crates</h1>
        <p className="font-mono text-[0.78rem] mt-2" style={{ color: "rgba(255,255,255,0.35)" }}>
          Spend Fossils for a chance at big rewards. Every crate is a roll of the dice.
        </p>
      </div>

      {/* Reward reveal overlay */}
      {result && showResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
          onClick={() => { setResult(null); setShowResult(false); }}>
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative z-10 flex flex-col items-center" style={{ animation: "crateReveal 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards" }}>
            {/* Particles */}
            <div className="relative w-48 h-48 flex items-center justify-center mb-6">
              <Particles color={RARITY_COLOR[result.reward.rarity]} />
              {/* Crate icon with shake */}
              <div className="w-28 h-28 flex items-center justify-center relative"
                style={{
                  background: `${RARITY_COLOR[result.reward.rarity]}15`,
                  border: `2px solid ${RARITY_COLOR[result.reward.rarity]}`,
                  clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)",
                  animation: result.reward.rarity === "legendary" ? "legendaryPulse 1.5s ease-in-out infinite" : undefined,
                }}>
                <Package size={48} style={{ color: RARITY_COLOR[result.reward.rarity] }} />
              </div>
            </div>

            <div className="text-center px-8 py-6 relative"
              style={{
                clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,0 100%)",
                background: "#0d0d0d",
                border: `1px solid ${RARITY_COLOR[result.reward.rarity]}40`,
                boxShadow: `0 0 40px ${RARITY_GLOW[result.reward.rarity]}`,
                minWidth: 280,
              }}>
              <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-2"
                style={{ color: RARITY_COLOR[result.reward.rarity] }}>
                {result.reward.rarity}
              </p>
              <p className="font-heading text-[2.2rem] tracking-[2px] uppercase leading-none mb-1"
                style={{ color: RARITY_COLOR[result.reward.rarity], textShadow: `0 0 20px ${RARITY_GLOW[result.reward.rarity]}` }}>
                {result.reward.label}
              </p>
              <p className="font-mono text-[0.75rem] mt-3" style={{ color: "rgba(255,255,255,0.4)" }}>
                from {result.crateName}
              </p>
              <div className="flex items-center justify-center gap-2 mt-4">
                <FragmentIcon size={12} color="#5aaa30" />
                <span className="font-mono text-[0.75rem]" style={{ color: "rgba(255,255,255,0.4)" }}>
                  Balance: <span style={{ color: "#5aaa30" }}>{result.newBalance.toLocaleString()}</span>
                </span>
              </div>
              <p className="font-mono text-[0.65rem] tracking-[2px] uppercase mt-5" style={{ color: "rgba(255,255,255,0.2)" }}>
                click anywhere to close
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Balance bar */}
      <div className="flex items-center gap-3 mb-6 px-4 py-3"
        style={{ background: "rgba(90,170,48,0.06)", border: "1px solid rgba(90,170,48,0.15)" }}>
        <FragmentIcon size={14} color="#5aaa30" />
        <span className="font-mono text-[0.82rem]" style={{ color: "rgba(255,255,255,0.5)" }}>Your Balance:</span>
        <span className="font-mono font-black text-[1.1rem]" style={{ color: "#5aaa30", textShadow: "0 0 12px rgba(90,170,48,0.5)" }}>
          {balance.toLocaleString()}
        </span>
        <span className="font-mono text-[0.7rem] tracking-[2px] uppercase" style={{ color: "rgba(90,170,48,0.5)" }}>Fossils</span>
      </div>

      {/* Crate grid */}
      <div className="grid md:grid-cols-3 gap-5 mb-10">
        {crates.map(crate => {
          const canAfford = balance >= crate.price;
          const isOpening = opening === crate.id;
          const showOdds  = oddsOpen === crate.id;

          return (
            <div key={crate.id} className="flex flex-col relative overflow-hidden"
              style={{
                clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,0 100%)",
                background: "rgba(10,10,10,0.95)",
                border: `1px solid ${crate.color}30`,
                transition: "border-color 0.2s",
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = `${crate.color}60`)}
              onMouseLeave={e => (e.currentTarget.style.borderColor = `${crate.color}30`)}
            >
              {/* Top accent */}
              <div className="absolute top-0 left-0 right-0 h-[2px]"
                style={{ background: `linear-gradient(90deg, ${crate.color} 0%, ${crate.color}30 60%, transparent 100%)` }} />
              {/* Ambient glow */}
              <div className="absolute top-0 right-0 w-32 h-32 pointer-events-none"
                style={{ background: `radial-gradient(ellipse at 100% 0%, ${crate.color}12 0%, transparent 70%)` }} />

              <div className="p-6 flex-1 flex flex-col">
                {/* Crate icon */}
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-14 h-14 flex items-center justify-center flex-shrink-0"
                    style={{
                      background: `${crate.color}12`,
                      border: `1px solid ${crate.color}40`,
                      clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                    }}>
                    <Package size={28} style={{ color: crate.color }} />
                  </div>
                  <div>
                    <p className="font-heading text-[1.05rem] tracking-[2px] uppercase leading-tight" style={{ color: "#e8e8e8" }}>
                      {crate.name}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <FragmentIcon size={11} color={crate.color} />
                      <span className="font-mono font-bold text-[0.9rem]" style={{ color: crate.color }}>
                        {crate.price.toLocaleString()}
                      </span>
                      <span className="font-mono text-[0.65rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.3)" }}>
                        Fossils
                      </span>
                    </div>
                  </div>
                </div>

                <p className="font-mono text-[0.76rem] leading-relaxed mb-5" style={{ color: "rgba(255,255,255,0.4)" }}>
                  {crate.desc}
                </p>

                {/* Odds toggle */}
                <button
                  onClick={() => setOddsOpen(showOdds ? null : crate.id)}
                  className="flex items-center justify-between w-full mb-3 py-2 px-3 font-mono text-[0.7rem] tracking-[2px] uppercase transition-colors"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    color: "rgba(255,255,255,0.4)",
                  }}>
                  <span>View Odds</span>
                  {showOdds ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>

                {showOdds && (
                  <div className="mb-4 flex flex-col gap-1">
                    {crate.odds.map((o, i) => (
                      <div key={i} className="flex items-center justify-between px-3 py-1.5"
                        style={{
                          background: `${RARITY_COLOR[o.rarity]}08`,
                          border: `1px solid ${RARITY_COLOR[o.rarity]}20`,
                        }}>
                        <span className="font-mono text-[0.72rem]" style={{ color: "rgba(255,255,255,0.6)" }}>{o.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[0.65rem] tracking-[1px] uppercase" style={{ color: RARITY_COLOR[o.rarity] }}>{o.rarity}</span>
                          <span className="font-mono text-[0.72rem] font-bold" style={{ color: RARITY_COLOR[o.rarity] }}>{pct(o.weight, crate.id)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!canAfford && (
                  <div className="flex items-center gap-2 mb-3 px-3 py-2"
                    style={{ background: "rgba(255,100,100,0.06)", border: "1px solid rgba(255,100,100,0.15)" }}>
                    <AlertTriangle size={12} style={{ color: "#ff6464" }} />
                    <span className="font-mono text-[0.7rem]" style={{ color: "#ff6464" }}>Not enough Fossils</span>
                  </div>
                )}

                <button
                  onClick={() => openCrate(crate.id)}
                  disabled={!canAfford || !!opening}
                  className="mt-auto w-full py-3 font-mono text-[0.82rem] tracking-[3px] uppercase font-bold transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    background: canAfford && !opening ? `linear-gradient(90deg, ${crate.color}cc, ${crate.color}99)` : "rgba(255,255,255,0.04)",
                    border: `1px solid ${crate.color}${canAfford && !opening ? "80" : "30"}`,
                    color: canAfford && !opening ? "#000" : "rgba(255,255,255,0.25)",
                    clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
                    boxShadow: canAfford && !opening ? `0 0 20px ${crate.color}30` : "none",
                    animation: isOpening ? "crateShake 0.4s ease-in-out" : undefined,
                  }}>
                  {isOpening ? <Loader2 size={14} className="animate-spin" /> : <Package size={14} />}
                  {isOpening ? "Opening..." : "Open Crate"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* History */}
      <div className="clip-card p-6" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center gap-2 mb-5">
          <Clock size={14} style={{ color: "rgba(255,255,255,0.35)" }} />
          <p className="font-mono text-[0.78rem] tracking-[3px] uppercase" style={{ color: "rgba(255,255,255,0.4)" }}>
            Recent Openings
          </p>
        </div>

        {history.length === 0 ? (
          <p className="font-mono text-[0.75rem]" style={{ color: "rgba(255,255,255,0.25)" }}>
            No crates opened yet. Be the first to crack one open.
          </p>
        ) : (
          <div className="flex flex-col divide-y" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
            {history.map(h => {
              const crate = crates.find(c => c.id === h.crate_id);
              const crateColor = crate?.color ?? "#888";
              return (
                <div key={h.id} className="flex items-center gap-4 py-3">
                  <div className="w-8 h-8 flex items-center justify-center flex-shrink-0"
                    style={{
                      background: `${crateColor}12`,
                      border: `1px solid ${crateColor}30`,
                      clipPath: "polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%)",
                    }}>
                    <Package size={14} style={{ color: crateColor }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-[0.8rem]" style={{ color: "#e0e0e0" }}>
                      {crate?.name ?? h.crate_id}
                    </p>
                    <p className="font-mono text-[0.68rem]" style={{ color: "rgba(255,255,255,0.35)" }}>
                      Cost: {h.cost.toLocaleString()} Fossils · {timeAgo(h.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Trophy size={12} style={{ color: "#fbbf24" }} />
                    <span className="font-mono text-[0.82rem] font-bold" style={{ color: "#5aaa30" }}>
                      +{h.reward_amount.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
