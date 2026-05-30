import { useState, useEffect } from "react";
import { X, Gift, Lock, Check } from "lucide-react";
import { toast } from "sonner";
import { dailyApi } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useNotificationStore } from "@/stores/notificationStore";
import { FragmentIcon } from "@/components/svg/DinoSVGs";
import { playChestCreak, playChestReward, primeAudio } from "@/lib/sounds";

// ── Constants ──────────────────────────────────────────────────────────────────
const REWARDS = [
  { day: 1, fragments: 500  },
  { day: 2, fragments: 750  },
  { day: 3, fragments: 1000 },
  { day: 4, fragments: 1500 },
  { day: 5, fragments: 2000 },
  { day: 6, fragments: 3000 },
  { day: 7, fragments: 5000, apex: true },
];

// Fixed atmospheric micro-particles — no random() so no hydration issues
const PARTICLES = [
  { x: 8,   y: 15, r: 1.4, d: 3.2, dl: 0.0 },
  { x: 91,  y: 22, r: 1.0, d: 4.1, dl: 0.6 },
  { x: 24,  y: 68, r: 1.8, d: 2.7, dl: 1.3 },
  { x: 76,  y: 54, r: 1.2, d: 3.8, dl: 0.2 },
  { x: 52,  y: 84, r: 2.0, d: 3.0, dl: 1.9 },
  { x: 39,  y: 9,  r: 0.9, d: 2.4, dl: 0.8 },
  { x: 63,  y: 41, r: 2.2, d: 4.4, dl: 2.2 },
  { x: 14,  y: 53, r: 1.3, d: 3.6, dl: 0.4 },
  { x: 86,  y: 79, r: 1.6, d: 2.9, dl: 1.1 },
  { x: 45,  y: 32, r: 1.1, d: 3.3, dl: 0.0 },
  { x: 70,  y: 67, r: 1.7, d: 2.6, dl: 1.7 },
  { x: 30,  y: 90, r: 1.3, d: 4.6, dl: 0.7 },
  { x: 18,  y: 38, r: 0.8, d: 3.9, dl: 1.5 },
  { x: 82,  y: 46, r: 1.5, d: 2.8, dl: 0.3 },
];

const MODAL_CSS = `
  @keyframes gifts-rise {
    from { transform: translateY(36px) scale(0.94); opacity: 0; }
    to   { transform: translateY(0) scale(1);       opacity: 1; }
  }
  @keyframes gifts-backdrop {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes node-ring {
    0%   { transform: scale(0.9); opacity: 0.7; }
    100% { transform: scale(2.4); opacity: 0; }
  }
  @keyframes feature-breathe {
    0%, 100% { box-shadow: 0 0 24px var(--accent-glow-a), 0 0 60px var(--accent-glow-b); }
    50%       { box-shadow: 0 0 40px var(--accent-glow-a), 0 0 100px var(--accent-glow-b); }
  }
  @keyframes btn-pulse {
    0%, 100% { box-shadow: 0 0 20px var(--btn-glow); }
    50%       { box-shadow: 0 0 50px var(--btn-glow), 0 0 90px var(--btn-glow-2); }
  }
  @keyframes btn-shine {
    0%   { transform: translateX(-100%) skewX(-20deg); }
    100% { transform: translateX(380%) skewX(-20deg); }
  }
  @keyframes micro-float {
    0%, 100% { transform: translateY(0px) rotate(0deg);   opacity: 0.07; }
    50%       { transform: translateY(-13px) rotate(6deg); opacity: 0.15; }
  }
  @keyframes burst-ring {
    0%   { transform: scale(0.5); opacity: 0.8; }
    100% { transform: scale(3.5); opacity: 0; }
  }
  @keyframes burst-flash {
    0%  { opacity: 0; }
    20% { opacity: 0.6; }
    100%{ opacity: 0; }
  }
  @keyframes reward-pop {
    0%   { transform: scale(0.2) translateY(16px); opacity: 0; }
    60%  { transform: scale(1.1) translateY(-4px); opacity: 1; }
    100% { transform: scale(1)   translateY(0px);  opacity: 1; }
  }
  @keyframes fossil-fly {
    0%   { transform: translateY(0)   scale(1); opacity: 1; }
    100% { transform: translateY(-90px) scale(0.4); opacity: 0; }
  }
  @keyframes fire-flicker {
    0%, 100% { transform: scaleY(1)    scaleX(1); }
    33%       { transform: scaleY(1.1)  scaleX(0.93); }
    66%       { transform: scaleY(0.95) scaleX(1.05); }
  }
  @keyframes shine-sweep {
    0%   { transform: translateX(-100%) skewX(-15deg); }
    100% { transform: translateX(380%)  skewX(-15deg); }
  }
  @keyframes apex-holo {
    0%   { background-position: 0% 50%; }
    50%  { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }
  @keyframes track-fill {
    from { width: 0%; }
    to   { width: 100%; }
  }
  @keyframes claimed-slide {
    from { transform: translateY(10px); opacity: 0; }
    to   { transform: translateY(0);   opacity: 1; }
  }
`;

function fmt(secs: number) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

// Floating fossil particles shown after claim
const FOSSIL_FLIES = [
  { l: 12, delay: 0.00, size: 10, dur: 1.1 },
  { l: 24, delay: 0.08, size: 7,  dur: 0.9 },
  { l: 38, delay: 0.14, size: 12, dur: 1.3 },
  { l: 50, delay: 0.05, size: 8,  dur: 1.0 },
  { l: 62, delay: 0.18, size: 10, dur: 1.2 },
  { l: 76, delay: 0.10, size: 7,  dur: 0.95 },
  { l: 88, delay: 0.03, size: 11, dur: 1.15 },
];

interface Props { onClose: () => void; onClaimed?: () => void }

export default function LoginGiftsModal({ onClose, onClaimed }: Props) {
  const { updateProfile }  = useAuthStore();
  const { push }           = useNotificationStore();

  const [claimed,     setClaimed]     = useState(false);
  const [cycleDay,    setCycleDay]    = useState(1);
  const [streak,      setStreak]      = useState(0);
  const [nextInSecs,  setNextInSecs]  = useState(0);
  const [loading,     setLoading]     = useState(true);
  const [claiming,    setClaiming]    = useState(false);
  const [justClaimed, setJustClaimed] = useState(false);
  const [claimedAmt,  setClaimedAmt]  = useState(0);
  const [burst,       setBurst]       = useState(false);

  useEffect(() => {
    dailyApi.status().then(s => {
      setClaimed(s.claimed);
      setCycleDay(s.cycleDay);
      setStreak(s.streak);
      setNextInSecs(s.nextInSecs);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!claimed || nextInSecs <= 0) return;
    const id = setInterval(() => setNextInSecs(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [claimed, nextInSecs]);

  async function handleClaim() {
    if (claimed || claiming) return;
    primeAudio();
    playChestCreak();
    setClaiming(true);
    try {
      const res = await dailyApi.claim();
      const isApex = res.cycleDay === 7;
      playChestReward(isApex);
      setClaimedAmt(res.bonus);
      setClaimed(true);
      setCycleDay(res.cycleDay);
      setStreak(res.streak);
      setNextInSecs(72000);
      setBurst(true);
      setTimeout(() => setBurst(false), 800);
      setJustClaimed(true);
      onClaimed?.();
      updateProfile({ fragments: res.balance });
      push({
        type:  "fragment_received",
        title: isApex ? "APEX REWARD CLAIMED!" : "Daily Bonus Claimed",
        body:  `+${res.bonus.toLocaleString()} Fossils — Day ${res.cycleDay} streak!`,
        href:  "/dashboard",
      });
      toast.success(`+${res.bonus.toLocaleString()} Fossils claimed!`);
    } catch (err: any) {
      toast.error(err?.message === "too_soon" ? "Already claimed today." : "Failed to claim bonus.");
    } finally {
      setClaiming(false);
    }
  }

  const claimedCount   = claimed ? cycleDay : cycleDay - 1;
  const currentReward  = REWARDS[Math.min(cycleDay - 1, 6)];
  const isApex         = cycleDay === 7;
  const accent         = isApex ? "#ffd700" : "#d4520a";
  const accentB        = isApex ? "#e8a800" : "#e87a28";
  const accentGlowA    = isApex ? "rgba(255,215,0,0.25)" : "rgba(212,82,10,0.25)";
  const accentGlowB    = isApex ? "rgba(255,215,0,0.08)" : "rgba(212,82,10,0.08)";
  const trackFraction  = claimedCount > 0 ? (claimedCount - 1) / 6 : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <style>{MODAL_CSS}</style>

      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/90 backdrop-blur-md"
        onClick={onClose}
        style={{ animation: "gifts-backdrop 0.2s ease" }}
      />

      {/* Modal shell */}
      <div
        className="relative z-10 w-full max-w-2xl overflow-hidden flex flex-col"
        style={{
          animation: "gifts-rise 0.38s cubic-bezier(0.34,1.56,0.64,1)",
          background: "linear-gradient(160deg, #100c09 0%, #0d0a07 45%, #100c09 100%)",
          border: `1px solid ${accent}30`,
          boxShadow: `0 0 80px ${accentGlowB}, 0 40px 120px rgba(0,0,0,0.95)`,
          clipPath: "polygon(0 0, calc(100% - 28px) 0, 100% 28px, 100% 100%, 28px 100%, 0 calc(100% - 28px))",
        }}
      >
        {/* ── Micro-particles ────────────────────────────────────────────── */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {PARTICLES.map((p, i) => (
            <div
              key={i}
              className="absolute rounded-full"
              style={{
                left: `${p.x}%`, top: `${p.y}%`,
                width: `${p.r * 2}px`, height: `${p.r * 2}px`,
                background: accent,
                animation: `micro-float ${p.d}s ease-in-out ${p.dl}s infinite`,
              }}
            />
          ))}
        </div>

        {/* ── Top accent line ─────────────────────────────────────────────── */}
        <div
          className="absolute top-0 left-0 right-0 h-[3px] z-20"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${accent} 25%, ${accentB} 50%, ${accent} 75%, transparent 100%)`,
            boxShadow: `0 0 14px ${accent}`,
          }}
        />

        {/* ── Burst overlay (on claim) ────────────────────────────────────── */}
        {burst && (
          <>
            <div
              className="absolute inset-0 pointer-events-none z-30"
              style={{
                background: `radial-gradient(circle, ${accent}35 0%, transparent 70%)`,
                animation: "burst-flash 0.5s ease-out forwards",
              }}
            />
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
            >
              <div
                className="rounded-full"
                style={{
                  width: "120px", height: "120px",
                  border: `3px solid ${accent}`,
                  animation: "burst-ring 0.7s ease-out forwards",
                }}
              />
            </div>
          </>
        )}

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div
          className="flex items-center justify-between px-6 pt-5 pb-4 z-10"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="p-2.5"
              style={{
                background: `${accent}15`,
                border: `1px solid ${accent}40`,
                clipPath: "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)",
              }}
            >
              <Gift size={17} style={{ color: accent }} />
            </div>
            <div>
              <h2 className="font-heading text-[1.3rem] tracking-[5px] uppercase" style={{ color: "#f0e8da" }}>
                Login Gifts
              </h2>
              <p className="font-mono text-[0.6rem] tracking-[3px] uppercase" style={{ color: `${accent}99` }}>
                {claimedCount}/7 Claimed
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Streak fire badge */}
            {streak > 0 && (
              <div
                className="flex items-center gap-2 px-3 py-1.5"
                style={{ background: "rgba(255,90,0,0.08)", border: "1px solid rgba(255,90,0,0.22)" }}
              >
                <span
                  style={{ fontSize: "1.1rem", display: "inline-block", animation: "fire-flicker 1s ease-in-out infinite" }}
                >🔥</span>
                <div>
                  <p className="font-mono text-[0.55rem] tracking-[2px] uppercase" style={{ color: "rgba(255,100,0,0.6)" }}>Streak</p>
                  <p className="font-heading text-[0.9rem] tracking-[1px]" style={{ color: "#ff7a2a" }}>{streak} days</p>
                </div>
              </div>
            )}

            {/* Countdown */}
            {claimed && nextInSecs > 0 && (
              <div className="text-right">
                <p className="font-mono text-[0.55rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>Next in</p>
                <p className="font-heading text-[0.9rem] tracking-[2px]" style={{ color: accent }}>{fmt(nextInSecs)}</p>
              </div>
            )}

            <button onClick={onClose} className="hover:opacity-60 transition-opacity" style={{ color: "rgba(255,255,255,0.3)" }}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ── Day-path timeline ───────────────────────────────────────────── */}
        <div className="px-6 pt-6 pb-2 z-10">
          {loading ? (
            <div className="h-16 flex items-center justify-center">
              <div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: `${accent}60`, borderTopColor: "transparent" }} />
            </div>
          ) : (
            <div className="relative flex items-start justify-between">
              {/* Base track */}
              <div
                className="absolute h-[2px]"
                style={{ top: "20px", left: "20px", right: "20px", background: "rgba(255,255,255,0.06)" }}
              />
              {/* Filled track */}
              {trackFraction > 0 && (
                <div
                  className="absolute h-[2px] transition-all duration-700"
                  style={{
                    top: "20px",
                    left: "20px",
                    width: `calc((100% - 40px) * ${trackFraction})`,
                    background: `linear-gradient(90deg, #d4520a, ${accent})`,
                    boxShadow: `0 0 8px ${accent}80`,
                  }}
                />
              )}

              {REWARDS.map(r => {
                const isDone   = r.day < cycleDay || (r.day === cycleDay && claimed);
                const isActive = r.day === cycleDay && !claimed;
                const col      = r.apex ? "#ffd700" : "#d4520a";
                const nodeSize = isActive ? 40 : 32;

                return (
                  <div key={r.day} className="relative flex flex-col items-center gap-1.5" style={{ zIndex: 10 }}>
                    {/* Node */}
                    <div
                      className="relative flex items-center justify-center rounded-full transition-all duration-300"
                      style={{
                        width: `${nodeSize}px`,
                        height: `${nodeSize}px`,
                        color: col,
                        background: isDone
                          ? `${col}20`
                          : isActive
                            ? `${col}22`
                            : "rgba(255,255,255,0.03)",
                        border: `${isActive ? 2 : 1}px solid ${isDone || isActive ? col : "rgba(255,255,255,0.1)"}`,
                        boxShadow: isActive
                          ? `0 0 18px ${col}70, 0 0 36px ${col}30`
                          : isDone
                            ? `0 0 6px ${col}35`
                            : "none",
                        animation: isActive ? "feature-breathe 2s ease-in-out infinite" : "none",
                        ["--accent-glow-a" as any]: `${col}30`,
                        ["--accent-glow-b" as any]: `${col}10`,
                      }}
                    >
                      {isDone ? (
                        <Check size={isActive ? 16 : 13} style={{ color: col }} />
                      ) : isActive ? (
                        <FragmentIcon size={15} color={col} />
                      ) : (
                        <Lock size={11} style={{ color: "rgba(255,255,255,0.14)" }} />
                      )}

                      {/* Pulsing ring on active node */}
                      {isActive && (
                        <div
                          className="absolute inset-0 rounded-full pointer-events-none"
                          style={{ border: `1.5px solid ${col}`, animation: "node-ring 1.8s ease-out infinite" }}
                        />
                      )}
                    </div>

                    {/* Label */}
                    <span
                      className="font-mono text-[0.5rem] tracking-[1px] uppercase"
                      style={{
                        color: isDone
                          ? `${col}70`
                          : isActive
                            ? col
                            : "rgba(255,255,255,0.14)",
                      }}
                    >
                      {r.apex ? "APEX" : `D${r.day}`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Feature area ────────────────────────────────────────────────── */}
        <div className="px-6 py-4 z-10">
          <div
            className="relative overflow-hidden flex flex-col items-center justify-center py-10 gap-3"
            style={{
              background: justClaimed
                ? "linear-gradient(160deg, rgba(90,170,48,0.1) 0%, rgba(10,8,6,0.98) 70%)"
                : claimed
                  ? "rgba(10,8,6,0.8)"
                  : isApex
                    ? "linear-gradient(160deg, rgba(255,215,0,0.1) 0%, rgba(10,8,6,0.98) 70%)"
                    : "linear-gradient(160deg, rgba(212,82,10,0.12) 0%, rgba(10,8,6,0.98) 70%)",
              border: `1px solid ${justClaimed ? "rgba(90,170,48,0.25)" : `${accent}22`}`,
              clipPath: "polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))",
              transition: "background 0.7s, border 0.7s",
              minHeight: "180px",
            }}
          >
            {/* Radial background glow */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: justClaimed
                  ? "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(90,170,48,0.1) 0%, transparent 70%)"
                  : `radial-gradient(ellipse 70% 60% at 50% 50%, ${accentGlowB} 0%, transparent 70%)`,
              }}
            />

            {/* APEX holographic shimmer */}
            {isApex && !justClaimed && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: "linear-gradient(125deg, rgba(255,215,0,0) 0%, rgba(255,215,0,0.06) 40%, rgba(255,100,0,0.04) 60%, rgba(255,215,0,0) 100%)",
                  backgroundSize: "300% 300%",
                  animation: "apex-holo 4s ease infinite",
                }}
              />
            )}

            {/* Shine sweep when unclaimed */}
            {!claimed && (
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div
                  className="absolute top-0 bottom-0 w-[50px]"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${accent}18, transparent)`,
                    animation: "shine-sweep 3.5s ease-in-out 1.5s infinite",
                  }}
                />
              </div>
            )}

            {/* ── POST-CLAIM celebration ── */}
            {justClaimed && (
              <div
                className="flex flex-col items-center gap-3 relative z-10"
                style={{ animation: "reward-pop 0.55s cubic-bezier(0.34,1.56,0.64,1) both" }}
              >
                {/* Flying fossil particles */}
                {FOSSIL_FLIES.map((f, i) => (
                  <div
                    key={i}
                    className="absolute pointer-events-none"
                    style={{
                      left: `${f.l}%`,
                      bottom: "20%",
                      animation: `fossil-fly ${f.dur}s ease-out ${f.delay}s forwards`,
                    }}
                  >
                    <FragmentIcon size={f.size} color={i % 2 === 0 ? "#5aaa30" : "#d4520a"} />
                  </div>
                ))}

                <p className="font-mono text-[0.62rem] tracking-[6px] uppercase" style={{ color: "rgba(90,170,48,0.6)" }}>
                  Reward Claimed
                </p>
                <div className="flex items-baseline gap-2">
                  <FragmentIcon size={24} color="#5aaa30" />
                  <span
                    className="font-heading leading-none tracking-[2px]"
                    style={{
                      fontSize: "3.4rem",
                      color: "#5aaa30",
                      textShadow: "0 0 40px rgba(90,170,48,0.6), 0 0 80px rgba(90,170,48,0.2)",
                    }}
                  >
                    +{claimedAmt.toLocaleString()}
                  </span>
                </div>
                <p className="font-mono text-[0.6rem] tracking-[3px] uppercase" style={{ color: "rgba(90,170,48,0.4)" }}>
                  Fossils added to your balance
                </p>
              </div>
            )}

            {/* ── ALREADY CLAIMED (not just now) ── */}
            {claimed && !justClaimed && (
              <div
                className="flex flex-col items-center gap-2 relative z-10 text-center"
                style={{ animation: "claimed-slide 0.3s ease" }}
              >
                <p className="font-mono text-[0.6rem] tracking-[4px] uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>
                  Come back in
                </p>
                <p
                  className="font-heading tracking-[3px]"
                  style={{ fontSize: "2.8rem", color: accent, textShadow: `0 0 30px ${accent}50` }}
                >
                  {fmt(nextInSecs)}
                </p>
                <p className="font-mono text-[0.6rem] tracking-[3px] uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>
                  Day {(cycleDay % 7) + 1} — {REWARDS[cycleDay % 7].fragments.toLocaleString()} Fossils
                </p>
              </div>
            )}

            {/* ── AVAILABLE TO CLAIM ── */}
            {!claimed && !loading && (
              <div className="flex flex-col items-center gap-2 relative z-10 text-center">
                <p
                  className="font-mono text-[0.58rem] tracking-[5px] uppercase"
                  style={{ color: `${accent}88` }}
                >
                  {isApex ? "APEX REWARD" : `Day ${cycleDay} of 7`}
                </p>

                {/* Icon with glow rings */}
                <div className="relative my-1">
                  <div
                    className="w-14 h-14 flex items-center justify-center rounded-full"
                    style={{
                      background: `${accent}18`,
                      border: `1.5px solid ${accent}55`,
                      boxShadow: `0 0 24px ${accentGlowA}`,
                    }}
                  >
                    <FragmentIcon size={26} color={accent} />
                  </div>
                  {/* Ring 1 */}
                  <div
                    className="absolute inset-0 rounded-full pointer-events-none"
                    style={{ border: `1px solid ${accent}55`, animation: "node-ring 2s ease-out 0s infinite" }}
                  />
                  {/* Ring 2 */}
                  <div
                    className="absolute inset-0 rounded-full pointer-events-none"
                    style={{ border: `1px solid ${accent}30`, animation: "node-ring 2s ease-out 0.5s infinite" }}
                  />
                </div>

                {/* Reward amount — large */}
                <div className="flex items-baseline gap-1.5">
                  <span
                    className="font-heading leading-none tracking-[1px]"
                    style={{
                      fontSize: "clamp(2.8rem, 6vw, 3.6rem)",
                      color: accent,
                      textShadow: `0 0 50px ${accent}70, 0 0 100px ${accent}25`,
                    }}
                  >
                    {currentReward?.fragments.toLocaleString()}
                  </span>
                </div>
                <p className="font-mono text-[0.58rem] tracking-[5px] uppercase" style={{ color: `${accent}60` }}>
                  Fossils
                </p>
              </div>
            )}

            {/* Loading skeleton */}
            {!claimed && loading && (
              <div className="flex flex-col items-center gap-3 relative z-10">
                <div className="w-14 h-14 rounded-full animate-pulse" style={{ background: "rgba(255,255,255,0.04)" }} />
                <div className="w-28 h-8 animate-pulse rounded" style={{ background: "rgba(255,255,255,0.04)" }} />
              </div>
            )}
          </div>
        </div>

        {/* ── Claim button / claimed state ────────────────────────────────── */}
        <div className="px-6 pb-6 z-10">
          {!claimed ? (
            <button
              onClick={handleClaim}
              disabled={claiming || loading}
              className="relative w-full overflow-hidden flex items-center justify-center gap-3 py-4 font-mono text-[0.82rem] tracking-[4px] uppercase font-bold text-black transition-all active:scale-[0.98]"
              style={{
                background: isApex
                  ? "linear-gradient(135deg, #ffd700 0%, #e8a800 50%, #ffd700 100%)"
                  : "linear-gradient(135deg, #d4520a 0%, #e87a28 50%, #d4520a 100%)",
                backgroundSize: "200% 100%",
                clipPath: "polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))",
                animation: !claiming && !loading ? "btn-pulse 2s ease-in-out infinite" : "none",
                opacity: claiming || loading ? 0.65 : 1,
                ["--btn-glow" as any]   : isApex ? "rgba(255,215,0,0.45)" : "rgba(212,82,10,0.45)",
                ["--btn-glow-2" as any] : isApex ? "rgba(255,215,0,0.12)" : "rgba(212,82,10,0.12)",
              }}
            >
              {/* Shine sweep */}
              {!claiming && !loading && (
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                  <div
                    className="absolute top-0 bottom-0 w-[70px]"
                    style={{
                      background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent)",
                      animation: "btn-shine 2.8s ease-in-out 0.8s infinite",
                    }}
                  />
                </div>
              )}
              <Gift size={16} className="relative z-10" />
              <span className="relative z-10">
                {claiming
                  ? "Claiming..."
                  : isApex
                    ? "Claim Apex Reward"
                    : "Claim Daily Bonus"}
              </span>
            </button>
          ) : (
            <div
              className="w-full flex items-center justify-center py-3 gap-2"
              style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              <Check size={12} style={{ color: "rgba(255,255,255,0.2)" }} />
              <p className="font-mono text-[0.62rem] tracking-[3px] uppercase" style={{ color: "rgba(255,255,255,0.25)" }}>
                {justClaimed ? "Streak ongoing — see you tomorrow!" : "Already claimed today"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
