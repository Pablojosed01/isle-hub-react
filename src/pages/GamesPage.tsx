import { useState, useRef, useEffect, useCallback } from "react";
import { Dices, TrendingUp, RefreshCw, Target, Zap, BarChart2, Bomb, Coins, Skull } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";
import { FragmentIcon } from "@/components/svg/DinoSVGs";
import {
  primeAudio, playRollSpin, playRollResult,
  playCrashStart, playCrashTick, playCrashout, playCrashBoom, playUIClick,
} from "@/lib/sounds";

// ── CSS keyframes ─────────────────────────────────────────────────────────────
const GAMES_CSS = `
  @keyframes coinflip-spin {
    0%   { transform: scaleX(1); }
    25%  { transform: scaleX(0.06); }
    50%  { transform: scaleX(1); }
    75%  { transform: scaleX(0.06); }
    100% { transform: scaleX(1); }
  }
  @keyframes mine-pop {
    0%   { transform: scale(0.5); opacity: 0; }
    65%  { transform: scale(1.2); }
    100% { transform: scale(1); opacity: 1; }
  }
  @keyframes pulse-dot {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }
  @keyframes pulse-border {
    0%, 100% { opacity: 0.7; }
    50% { opacity: 1; }
  }
`;

// ── Game meta ─────────────────────────────────────────────────────────────────
const GAME_META = {
  roll:     { label: "Roll",     icon: Dices,      color: "#dc2626", desc: "Predict the color",  odds: "2× or 14×" },
  crash:    { label: "Crash",    icon: TrendingUp, color: "#5aaa30", desc: "Cash out in time",   odds: "Up to ∞×"  },
  mines:    { label: "Mines",    icon: Bomb,       color: "#f59e0b", desc: "Dodge the mines",     odds: "Up to 24×" },
  coinflip: { label: "Coinflip", icon: Coins,      color: "#00e5ff", desc: "50/50 pure luck",    odds: "2×"        },
} as const;
type Tab = keyof typeof GAME_META;

// ── Shared types ──────────────────────────────────────────────────────────────
type RollColor  = "red" | "black" | "green";
type RollPhase  = "idle" | "spinning" | "result";
type CrashPhase = "idle" | "placing" | "running" | "result";
type MinesPhase = "idle" | "starting" | "playing" | "cashingout" | "result";
type FlipSide   = "dino" | "fossil";
type FlipPhase  = "idle" | "flipping" | "result";

const QUICK      = [10, 100, 500, 1_000, 5_000, 10_000];
const CRASH_RATE = 0.15;

// ── Helpers ───────────────────────────────────────────────────────────────────
function multiColor(m: number): string {
  if (m < 1.5) return "#5aaa30";
  if (m < 3)   return "#84cc16";
  if (m < 6)   return "#facc15";
  if (m < 10)  return "#fb923c";
  return "#f43f5e";
}

function delay(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

const ERROR_MESSAGES: Record<string, string> = {
  unauthorized:                 "Please log in to play.",
  insufficient_fragments:       "Not enough Fossils.",
  invalid_amount:               "Invalid bet amount.",
  invalid_color:                "Invalid color selection.",
  invalid_side:                 "Invalid side selection.",
  invalid_mines_count:          "Invalid mines count.",
  round_already_active:         "You already have an active game.",
  round_not_found:              "Session expired — start a new game.",
  round_id_required:            "Round ID missing.",
  cell_already_revealed:        "That cell was already revealed.",
  invalid_cell_index:           "Invalid cell.",
  must_reveal_at_least_one_cell:"Reveal at least one cell before cashing out.",
  concurrent_update:            "Balance conflict — try again.",
  too_many_requests:            "Slow down — too many requests.",
  forbidden:                    "Not your game.",
};

function friendlyError(code: string): string {
  return ERROR_MESSAGES[code] ?? (code || "Something went wrong.");
}

// ── Shared sub-components ─────────────────────────────────────────────────────
function AmountRow({
  amount, setAmount, disabled, balance,
}: {
  amount: number; setAmount: (n: number) => void; disabled: boolean; balance: number;
}) {
  return (
    <div>
      <p className="font-mono text-[0.54rem] tracking-[3px] uppercase mb-2" style={{ color: "rgba(255,255,255,0.22)" }}>
        Bet Amount
      </p>
      <div className="flex gap-1 flex-wrap mb-2">
        {QUICK.map(a => (
          <button key={a} disabled={disabled} onClick={() => setAmount(a)}
            className="font-mono text-[0.58rem] tracking-[0.5px] px-2.5 py-1 transition-all"
            style={{
              background: amount === a ? "rgba(90,170,48,0.12)" : "rgba(255,255,255,0.03)",
              border: `1px solid ${amount === a ? "rgba(90,170,48,0.4)" : "rgba(255,255,255,0.07)"}`,
              color: amount === a ? "#5aaa30" : "rgba(255,255,255,0.3)",
              cursor: disabled ? "not-allowed" : "pointer",
            }}>
            {a >= 1000 ? `${a / 1000}k` : a}
          </button>
        ))}
        <button disabled={disabled} onClick={() => setAmount(Math.max(10, Math.floor(amount / 2)))}
          className="font-mono text-[0.58rem] tracking-[0.5px] px-2.5 py-1 transition-all"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.3)", cursor: disabled ? "not-allowed" : "pointer" }}>
          ½
        </button>
        <button disabled={disabled} onClick={() => setAmount(Math.min(amount * 2, balance, 100_000))}
          className="font-mono text-[0.58rem] tracking-[0.5px] px-2.5 py-1 transition-all"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.3)", cursor: disabled ? "not-allowed" : "pointer" }}>
          2×
        </button>
        <button disabled={disabled} onClick={() => setAmount(Math.min(balance, 100_000))}
          className="font-mono text-[0.58rem] tracking-[0.5px] px-2.5 py-1 transition-all"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.3)", cursor: disabled ? "not-allowed" : "pointer" }}>
          Max
        </button>
      </div>
      <input
        type="number" value={amount} min={10} max={100000} disabled={disabled}
        onChange={e => setAmount(Math.max(10, Math.min(100_000, Number(e.target.value) || 10)))}
        className="w-full font-mono text-[0.9rem] px-3 py-2.5 bg-transparent outline-none"
        style={{ border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.85)" }}
      />
    </div>
  );
}

function SessionStats({ wins, losses, net }: { wins: number; losses: number; net: number }) {
  if (wins + losses === 0) return null;
  return (
    <div className="flex items-center gap-4 px-4 py-2.5 flex-wrap"
      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <div className="flex items-center gap-1.5">
        <BarChart2 size={10} style={{ color: "rgba(255,255,255,0.2)" }} />
        <span className="font-mono text-[0.54rem] tracking-[3px] uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>Session</span>
      </div>
      <div className="flex items-center gap-1">
        <span className="font-mono text-[0.65rem]" style={{ color: "#5aaa30" }}>{wins}W</span>
        <span className="font-mono text-[0.58rem] opacity-30">/</span>
        <span className="font-mono text-[0.65rem]" style={{ color: "#f43f5e" }}>{losses}L</span>
      </div>
      <div className="flex items-center gap-1">
        <FragmentIcon size={9} color={net >= 0 ? "#5aaa30" : "#f43f5e"} />
        <span className="font-mono text-[0.65rem] font-bold" style={{ color: net >= 0 ? "#5aaa30" : "#f43f5e" }}>
          {net >= 0 ? "+" : ""}{net.toLocaleString()}
        </span>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ROLL GAME
// ══════════════════════════════════════════════════════════════════════════════

const CELL_W    = 64;
const CELL_GAP  = 3;
const CELL_STEP = CELL_W + CELL_GAP;
const REEL_LEN  = 320;
const LAND_IDX  = REEL_LEN - 20;
const TARGET_OFFSET = LAND_IDX * CELL_STEP + CELL_W / 2;

function buildReel(result: RollColor): RollColor[] {
  const cells: RollColor[] = [];
  for (let i = 0; i < REEL_LEN; i++) {
    const r = Math.random();
    cells.push(r < 0.475 ? "red" : r < 0.95 ? "black" : "green");
  }
  cells[LAND_IDX] = result;
  return cells;
}

const COLOR = {
  red:   { bg: "#dc2626", border: "rgba(220,38,38,0.6)",  glow: "#dc262680", label: "Red",   pct: "47.5%", pay: "2×" },
  black: { bg: "#111111", border: "rgba(255,255,255,0.2)", glow: "#ffffff25", label: "Black", pct: "47.5%", pay: "2×" },
  green: { bg: "#16a34a", border: "rgba(22,163,74,0.6)",   glow: "#16a34a80", label: "Green", pct: "5%",   pay: "14×" },
};

type RollHistEntry = { color: RollColor; won: boolean; payout: number; bet: number };

function RollGame() {
  const { user, updateProfile } = useAuthStore();
  const setFossils = (f: number) => updateProfile({ fragments: f });

  const [picked, setPicked]   = useState<RollColor | null>(null);
  const [amount, setAmount]   = useState(100);
  const [phase, setPhase]     = useState<RollPhase>("idle");
  const [reel, setReel]       = useState<RollColor[]>([]);
  const [history, setHistory] = useState<RollHistEntry[]>([]);
  const [winResult, setWinResult] = useState<{ won: boolean; color: RollColor; payout: number } | null>(null);

  const stripRef = useRef<HTMLDivElement>(null);
  const rafRef   = useRef<number | null>(null);

  const wins   = history.filter(h => h.won).length;
  const losses = history.filter(h => !h.won).length;
  const net    = history.reduce((s, h) => s + (h.won ? h.payout - h.bet : -h.bet), 0);

  async function spin() {
    if (!picked || phase !== "idle") return;
    if (!user || user.fragments < amount) { toast.error("Insufficient Fossils"); return; }
    primeAudio();
    setPhase("spinning");
    setWinResult(null);

    let data: { result: RollColor; won: boolean; payout: number; net: number; newBalance: number };
    try {
      data = await api.post<typeof data>("/games/roll", { color: picked, amount });
    } catch (e: unknown) {
      setPhase("idle");
      toast.error(friendlyError((e as Error).message ?? ""));
      return;
    }

    const newReel = buildReel(data.result);
    setReel(newReel);

    if (stripRef.current) {
      stripRef.current.style.transform = "translateX(0px)";
      stripRef.current.style.transition = "none";
    }

    await new Promise(r => requestAnimationFrame(r));
    await new Promise(r => requestAnimationFrame(r));

    playRollSpin();

    const duration  = 3200;
    const startTime = performance.now();

    function animate(now: number) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased    = 1 - Math.pow(1 - progress, 4);
      const offset   = eased * TARGET_OFFSET;
      if (stripRef.current) stripRef.current.style.transform = `translateX(-${offset}px)`;
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        setFossils(data.newBalance);
        setHistory(h => [{ color: data.result, won: data.won, payout: data.payout, bet: amount }, ...h].slice(0, 50));
        setWinResult({ won: data.won, color: data.result, payout: data.payout });
        setPhase("result");
        playRollResult(data.won, data.result === "green");
        if (data.won) toast.success(`+${data.payout.toLocaleString()} Fossils!`);
        else toast.error(`-${amount.toLocaleString()} Fossils`);
        setTimeout(() => setPhase("idle"), 2500);
      }
    }
    rafRef.current = requestAnimationFrame(animate);
  }

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const streaks = (() => {
    const last = history.slice(0, 10);
    return {
      reds:   last.filter(h => h.color === "red").length,
      blacks: last.filter(h => h.color === "black").length,
      greens: last.filter(h => h.color === "green").length,
    };
  })();

  return (
    <div className="flex flex-col gap-4" style={{ border: "1px solid rgba(220,38,38,0.08)", padding: "1px" }}>
      <SessionStats wins={wins} losses={losses} net={net} />

      {/* Reel */}
      <div className="relative overflow-hidden" style={{
        height: "92px",
        background: "rgba(0,0,0,0.55)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}>
        <div ref={stripRef} className="absolute inset-y-0 flex items-center"
          style={{ left: "50%", gap: `${CELL_GAP}px`, willChange: "transform" }}>
          {reel.length === 0
            ? Array.from({ length: 32 }, (_, i) => {
                const r = i % 20;
                const c: RollColor = r < 9 ? "red" : r < 18 ? "black" : "green";
                return (
                  <div key={i} style={{
                    width: `${CELL_W}px`, height: "64px", flexShrink: 0,
                    background: COLOR[c].bg, border: `1px solid ${COLOR[c].border}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    opacity: 0.35,
                  }}>
                    <span className="font-mono text-[0.65rem] tracking-[2px] font-bold uppercase"
                      style={{ color: c === "black" ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.5)" }}>
                      {COLOR[c].label[0]}
                    </span>
                  </div>
                );
              })
            : reel.map((c, i) => {
                const isLanding = phase === "result" && i === LAND_IDX;
                return (
                  <div key={i} style={{
                    width: `${CELL_W}px`, height: isLanding ? "76px" : "62px",
                    flexShrink: 0,
                    background: COLOR[c].bg,
                    border: `${isLanding ? "2px" : "1px"} solid ${isLanding ? COLOR[c].border : `${COLOR[c].border}55`}`,
                    boxShadow: isLanding ? `0 0 24px ${COLOR[c].glow}, 0 0 50px ${COLOR[c].glow}` : "none",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "height 0.25s, box-shadow 0.25s",
                  }}>
                    <span className="font-mono text-[0.65rem] tracking-[2px] font-bold uppercase"
                      style={{ color: c === "black" ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.55)" }}>
                      {COLOR[c].label[0]}
                    </span>
                  </div>
                );
              })}
        </div>

        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] pointer-events-none z-10"
          style={{ background: "rgba(255,255,255,0.9)", boxShadow: "0 0 10px rgba(255,255,255,0.7)" }} />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 pointer-events-none z-10" style={{
          width: 0, height: 0,
          borderLeft: "8px solid transparent", borderRight: "8px solid transparent",
          borderTop: "12px solid rgba(255,255,255,0.9)",
        }} />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 pointer-events-none z-10" style={{
          width: 0, height: 0,
          borderLeft: "8px solid transparent", borderRight: "8px solid transparent",
          borderBottom: "12px solid rgba(255,255,255,0.9)",
        }} />
        <div className="absolute inset-y-0 left-0 w-28 pointer-events-none z-10"
          style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.92) 0%, transparent 100%)" }} />
        <div className="absolute inset-y-0 right-0 w-28 pointer-events-none z-10"
          style={{ background: "linear-gradient(270deg, rgba(0,0,0,0.92) 0%, transparent 100%)" }} />
        {phase === "spinning" && (
          <div className="absolute top-2 right-3 z-20 flex items-center gap-1.5">
            <RefreshCw size={9} className="animate-spin" style={{ color: "rgba(255,255,255,0.3)" }} />
            <span className="font-mono text-[0.52rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.3)" }}>Spinning</span>
          </div>
        )}
      </div>

      {phase === "result" && winResult && (
        <div className="flex items-center justify-between px-5 py-3" style={{
          background: winResult.won ? "rgba(90,170,48,0.08)" : "rgba(220,38,38,0.06)",
          border: `1px solid ${winResult.won ? "rgba(90,170,48,0.3)" : "rgba(220,38,38,0.18)"}`,
        }}>
          <div className="flex items-center gap-3">
            <div style={{
              width: "20px", height: "20px", flexShrink: 0,
              background: COLOR[winResult.color].bg,
              border: `1px solid ${COLOR[winResult.color].border}`,
              boxShadow: `0 0 10px ${COLOR[winResult.color].glow}`,
            }} />
            <span className="font-mono text-[0.72rem] tracking-[1.5px] uppercase font-bold"
              style={{ color: winResult.won ? "#5aaa30" : "#f43f5e" }}>
              {winResult.won ? "You Won!" : "You Lost"} — {COLOR[winResult.color].label}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <FragmentIcon size={11} color={winResult.won ? "#5aaa30" : "#f43f5e"} />
            <span className="font-mono text-[0.9rem] font-bold"
              style={{ color: winResult.won ? "#5aaa30" : "rgba(255,255,255,0.25)" }}>
              {winResult.won ? `+${winResult.payout.toLocaleString()}` : `-${amount.toLocaleString()}`}
            </span>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_290px] gap-4">
        <div style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(3,5,2,0.98)", padding: "22px" }}>
          <p className="font-mono text-[0.54rem] tracking-[4px] uppercase mb-4" style={{ color: "rgba(255,255,255,0.2)" }}>
            // Choose Color
          </p>
          <div className="grid grid-cols-3 gap-2 mb-5">
            {(["red", "black", "green"] as RollColor[]).map(c => {
              const cfg = COLOR[c];
              const active = picked === c;
              return (
                <button key={c}
                  onClick={() => { if (phase !== "idle") return; primeAudio(); playUIClick(); setPicked(c); }}
                  disabled={phase === "spinning"}
                  className="transition-all relative overflow-hidden"
                  style={{
                    padding: "16px 8px 14px",
                    background: active ? `${cfg.bg}20` : "rgba(255,255,255,0.02)",
                    border: `1px solid ${active ? cfg.border : "rgba(255,255,255,0.06)"}`,
                    boxShadow: active ? `0 0 20px ${cfg.glow}, inset 0 0 20px ${cfg.glow}30` : "none",
                    cursor: phase === "idle" ? "pointer" : "not-allowed",
                  }}>
                  <div style={{
                    width: "34px", height: "34px",
                    background: cfg.bg, margin: "0 auto 10px",
                    border: `1px solid ${cfg.border}`,
                    boxShadow: active ? `0 0 16px ${cfg.glow}` : "none",
                  }} />
                  <p className="font-mono text-[0.7rem] font-bold tracking-[1px] mb-0.5"
                    style={{ color: active ? "#fff" : "rgba(255,255,255,0.4)" }}>{cfg.label}</p>
                  <p className="font-mono text-[0.56rem]"
                    style={{ color: active ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.18)" }}>{cfg.pct}</p>
                  <p className="font-mono text-[0.62rem] font-bold tracking-[1px] mt-1"
                    style={{ color: active ? (cfg.bg === "#111111" ? "#fff" : cfg.bg) : "rgba(255,255,255,0.22)" }}>{cfg.pay}</p>
                  {active && (
                    <div className="absolute bottom-0 left-0 right-0 h-[2px]"
                      style={{ background: cfg.bg, boxShadow: `0 0 8px ${cfg.glow}` }} />
                  )}
                </button>
              );
            })}
          </div>
          <AmountRow amount={amount} setAmount={setAmount} disabled={phase !== "idle"} balance={user?.fragments ?? 0} />
          <button onClick={spin} disabled={!picked || phase !== "idle" || (user?.fragments ?? 0) < amount}
            className="w-full mt-4 font-mono text-[0.73rem] tracking-[3px] uppercase py-3.5 flex items-center justify-center gap-2 transition-all"
            style={{
              background: !picked || phase !== "idle" ? "rgba(255,255,255,0.02)"
                : picked === "green" ? "rgba(22,163,74,0.12)"
                : picked === "red" ? "rgba(220,38,38,0.12)"
                : "rgba(255,255,255,0.06)",
              border: `1px solid ${!picked || phase !== "idle" ? "rgba(255,255,255,0.06)"
                : picked === "green" ? "rgba(22,163,74,0.4)"
                : picked === "red" ? "rgba(220,38,38,0.4)"
                : "rgba(255,255,255,0.2)"}`,
              color: !picked || phase !== "idle" ? "rgba(255,255,255,0.2)"
                : picked === "green" ? "#16a34a"
                : picked === "red" ? "#dc2626"
                : "rgba(255,255,255,0.7)",
              cursor: !picked || phase !== "idle" ? "not-allowed" : "pointer",
            }}>
            {phase === "spinning"
              ? <><RefreshCw size={12} className="animate-spin" /> Spinning...</>
              : <><Dices size={13} /> Spin — {amount.toLocaleString()} Fossils</>}
          </button>
        </div>

        <div style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(3,5,2,0.98)", padding: "22px" }}>
          <p className="font-mono text-[0.54rem] tracking-[4px] uppercase mb-4" style={{ color: "rgba(255,255,255,0.2)" }}>
            // Recent Rolls
          </p>
          {history.length === 0 ? (
            <div className="py-10 text-center">
              <Dices size={20} className="mx-auto mb-3 opacity-10" style={{ color: "#fff" }} />
              <p className="font-mono text-[0.58rem] tracking-[2px] uppercase opacity-20">No rolls yet</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {history.slice(0, 25).map((h, i) => (
                  <div key={i} style={{
                    width: "18px", height: "18px", flexShrink: 0,
                    background: COLOR[h.color].bg, border: `1px solid ${COLOR[h.color].border}`,
                    boxShadow: i === 0 ? `0 0 8px ${COLOR[h.color].glow}` : "none",
                    opacity: Math.max(0.2, 1 - i * 0.035),
                  }} />
                ))}
              </div>
              <div className="flex flex-col gap-1 mb-4 max-h-[120px] overflow-y-auto" style={{ scrollbarWidth: "none" }}>
                {history.slice(0, 8).map((h, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div style={{ width: "10px", height: "10px", flexShrink: 0, background: COLOR[h.color].bg, border: `1px solid ${COLOR[h.color].border}` }} />
                    <span className="font-mono text-[0.6rem] flex-1" style={{ color: "rgba(255,255,255,0.25)" }}>{COLOR[h.color].label}</span>
                    <span className="font-mono text-[0.62rem] font-bold" style={{ color: h.won ? "#5aaa30" : "#f43f5e" }}>
                      {h.won ? `+${h.payout.toLocaleString()}` : `-${h.bet.toLocaleString()}`}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-white/5 flex flex-col gap-2">
                <p className="font-mono text-[0.52rem] tracking-[3px] uppercase mb-0.5" style={{ color: "rgba(255,255,255,0.15)" }}>
                  Last {Math.min(history.length, 10)} rolls
                </p>
                {[
                  { label: "Red",   count: streaks.reds,   color: "#dc2626" },
                  { label: "Black", count: streaks.blacks, color: "rgba(255,255,255,0.45)" },
                  { label: "Green", count: streaks.greens, color: "#16a34a" },
                ].map(s => (
                  <div key={s.label} className="flex items-center gap-2">
                    <div style={{ width: "8px", height: "8px", background: s.color, flexShrink: 0 }} />
                    <div className="flex-1 h-1 overflow-hidden" style={{ background: "rgba(255,255,255,0.05)" }}>
                      <div style={{
                        width: `${(s.count / Math.min(history.length, 10)) * 100}%`,
                        height: "100%", background: s.color, transition: "width 0.4s",
                      }} />
                    </div>
                    <span className="font-mono text-[0.56rem] w-3 text-right" style={{ color: "rgba(255,255,255,0.3)" }}>{s.count}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// CRASH GAME
// ══════════════════════════════════════════════════════════════════════════════

type CrashHistEntry = { crashPoint: number; won: boolean; payout: number; bet: number };

function CrashGame() {
  const { user, updateProfile } = useAuthStore();
  const setFossils = (f: number) => updateProfile({ fragments: f });

  const [amount, setAmount]           = useState(100);
  const [phase, setPhase]             = useState<CrashPhase>("idle");
  const [multiplier, setMulti]        = useState(1.0);
  const [result, setResult]           = useState<{ won: boolean; crashPoint: number; payout: number } | null>(null);
  const [autoCashout, setAutoCashout] = useState(false);
  const [autoCashoutAt, setAutoAt]    = useState(2.0);
  const [history, setHistory]         = useState<CrashHistEntry[]>([]);

  const rafRef           = useRef<number | null>(null);
  const startRef         = useRef<number>(0);
  const multiRef         = useRef(1.0);
  const roundRef         = useRef<string | null>(null);
  const phaseRef         = useRef<CrashPhase>("idle");
  const canvasRef        = useRef<HTMLCanvasElement>(null);
  const lastTickRef      = useRef<number>(0);
  const autoCashoutRef   = useRef(autoCashout);
  const autoCashoutAtRef = useRef(autoCashoutAt);

  phaseRef.current         = phase;
  autoCashoutRef.current   = autoCashout;
  autoCashoutAtRef.current = autoCashoutAt;

  const wins   = history.filter(h => h.won).length;
  const losses = history.filter(h => !h.won).length;
  const net    = history.reduce((s, h) => s + (h.won ? h.payout - h.bet : -h.bet), 0);

  const drawGraph = useCallback((elapsed: number, crashed?: number, cashedAt?: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const endTime  = crashed != null ? Math.log(crashed) / CRASH_RATE
      : cashedAt != null ? Math.log(cashedAt) / CRASH_RATE
      : elapsed;
    const endMulti = crashed ?? cashedAt ?? Math.exp(CRASH_RATE * elapsed);
    if (endTime <= 0) return;

    const isCrashed = crashed != null;
    const lineColor = isCrashed ? "#f43f5e" : multiColor(endMulti);

    ctx.setLineDash([3, 6]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    for (const m of [2, 5, 10, 20]) {
      if (m > endMulti * 1.4) continue;
      const tLine = Math.log(m) / CRASH_RATE;
      const x = (tLine / endTime) * (W - 20) + 10;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.font = "9px 'Share Tech Mono', monospace";
      ctx.fillText(`${m}×`, x + 3, H - 6);
    }
    ctx.setLineDash([]);

    const STEPS = 120;
    const pts: [number, number][] = [];
    for (let i = 0; i <= STEPS; i++) {
      const t = (endTime * i) / STEPS;
      const m = Math.exp(CRASH_RATE * t);
      const x = (t / endTime) * (W - 24) + 12;
      const pct = Math.sqrt((m - 1) / Math.max(endMulti - 1, 0.01));
      const y = H - 16 - pct * (H - 36);
      pts.push([x, y]);
    }

    const fillGrad = ctx.createLinearGradient(0, 0, 0, H);
    fillGrad.addColorStop(0, isCrashed ? "rgba(244,63,94,0.14)" : `${lineColor}22`);
    fillGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.beginPath();
    ctx.moveTo(pts[0][0], H);
    pts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(pts[pts.length - 1][0], H);
    ctx.closePath();
    ctx.fillStyle = fillGrad;
    ctx.fill();

    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = isCrashed ? "rgba(244,63,94,0.22)" : `${lineColor}30`;
    ctx.lineWidth = 8;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();

    const lineGrad = ctx.createLinearGradient(pts[0][0], 0, pts[pts.length - 1][0], 0);
    lineGrad.addColorStop(0, isCrashed ? "#f43f5e60" : "#5aaa3060");
    lineGrad.addColorStop(1, lineColor);
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const tip = pts[pts.length - 1];
    ctx.beginPath(); ctx.arc(tip[0], tip[1], 5, 0, Math.PI * 2);
    ctx.fillStyle = lineColor; ctx.fill();
    ctx.beginPath(); ctx.arc(tip[0], tip[1], 10, 0, Math.PI * 2);
    ctx.fillStyle = `${lineColor}35`; ctx.fill();

    if (isCrashed) {
      ctx.font = "bold 12px 'Share Tech Mono', monospace";
      ctx.fillStyle = "#f43f5e";
      ctx.fillText("✕ CRASHED", tip[0] - 42, tip[1] - 14);
    }
  }, []);

  const cashOutNow = useCallback(async () => {
    if (phaseRef.current !== "running" || !roundRef.current) return;
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    const currentMulti = multiRef.current;
    const id = roundRef.current;
    setPhase("placing");
    try {
      const data = await api.post<{ won: boolean; crashPoint: number; payout: number; net: number; newBalance: number }>(
        "/games/crash/cashout", { roundId: id, multiplier: currentMulti }
      );
      const elapsed = Math.log(Math.max(data.crashPoint, 1.01)) / CRASH_RATE;
      drawGraph(elapsed, data.won ? undefined : data.crashPoint, data.won ? currentMulti : undefined);
      setResult(data);
      setFossils(data.newBalance);
      setHistory(h => [{ crashPoint: data.crashPoint, won: data.won, payout: data.payout, bet: 0 }, ...h].slice(0, 15));
      setPhase("result");
      if (data.won) {
        playCrashout(currentMulti);
        toast.success(`Cashed out at ${currentMulti.toFixed(2)}× — +${data.payout.toLocaleString()} Fossils!`);
      } else {
        playCrashBoom();
        toast.error(`Crashed at ${data.crashPoint.toFixed(2)}×`);
      }
      setTimeout(() => { setPhase("idle"); setResult(null); setMulti(1.0); }, 3000);
    } catch (e: unknown) {
      setPhase("idle");
      toast.error(friendlyError((e as Error).message ?? ""));
    }
  }, [drawGraph]);

  const runAnimation = useCallback(() => {
    startRef.current    = performance.now();
    lastTickRef.current = performance.now();
    function tick(now: number) {
      const elapsed = (now - startRef.current) / 1000;
      const m = Math.exp(CRASH_RATE * elapsed);
      multiRef.current = m;
      setMulti(m);
      drawGraph(elapsed);

      const tickInterval = Math.max(40, 380 / Math.pow(m, 0.75));
      if (now - lastTickRef.current >= tickInterval) {
        playCrashTick(m);
        lastTickRef.current = now;
      }

      if (autoCashoutRef.current && m >= autoCashoutAtRef.current && phaseRef.current === "running") {
        cashOutNow();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [drawGraph, cashOutNow]);

  async function placeBet() {
    if (phase !== "idle") return;
    if (!user || user.fragments < amount) { toast.error("Insufficient Fossils"); return; }
    primeAudio();
    setPhase("placing");
    setResult(null);
    setMulti(1.0);
    try {
      const data = await api.post<{ roundId: string; newBalance: number }>("/games/crash/bet", { amount });
      roundRef.current = data.roundId;
      setFossils(data.newBalance);
      setPhase("running");
      playCrashStart();
      runAnimation();
    } catch (e: unknown) {
      setPhase("idle");
      toast.error(friendlyError((e as Error).message ?? ""));
    }
  }

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width > 0) { canvas.width = rect.width; canvas.height = rect.height; }
    };
    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    return () => observer.disconnect();
  }, []);

  const col       = multiColor(multiplier);
  const potential = Math.floor(amount * multiplier);

  return (
    <div className="flex flex-col gap-4" style={{ border: "1px solid rgba(90,170,48,0.08)", padding: "1px" }}>
      <SessionStats wins={wins} losses={losses} net={net} />

      <div className="grid lg:grid-cols-[1fr_300px] gap-4">
        <div className="flex flex-col gap-3">
          <div className="relative" style={{
            height: "280px", border: "1px solid rgba(255,255,255,0.07)",
            background: "rgba(0,0,0,0.5)", overflow: "hidden",
          }}>
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              {phase === "result" && result ? (
                <div className="text-center">
                  <p className="font-mono text-[0.6rem] tracking-[4px] uppercase mb-2"
                    style={{ color: result.won ? "rgba(90,170,48,0.6)" : "rgba(244,63,94,0.6)" }}>
                    {result.won ? "CASHED OUT" : "CRASHED AT"}
                  </p>
                  <p className="font-heading tabular-nums tracking-[1px]" style={{
                    fontSize: "clamp(2.8rem, 7vw, 5rem)",
                    color: result.won ? "#5aaa30" : "#f43f5e",
                    textShadow: `0 0 40px ${result.won ? "rgba(90,170,48,0.5)" : "rgba(244,63,94,0.5)"}`,
                  }}>
                    {result.won ? `${multiRef.current.toFixed(2)}×` : `${result.crashPoint.toFixed(2)}×`}
                  </p>
                  {result.won && (
                    <p className="font-mono text-[0.75rem] tracking-[2px] mt-1 flex items-center justify-center gap-1" style={{ color: "#5aaa30" }}>
                      <FragmentIcon size={11} color="#5aaa30" />
                      +{result.payout.toLocaleString()} Fossils
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center">
                  <p className="font-heading tabular-nums tracking-[1px] transition-colors" style={{
                    fontSize: "clamp(3rem, 8vw, 5.5rem)",
                    color: phase === "running" ? col : "rgba(255,255,255,0.07)",
                    textShadow: phase === "running" ? `0 0 60px ${col}55` : "none",
                    transition: "color 0.15s, text-shadow 0.15s",
                  }}>
                    {multiplier.toFixed(2)}×
                  </p>
                  {phase === "running" && (
                    <p className="font-mono text-[0.62rem] tracking-[2px] mt-1 flex items-center justify-center gap-1"
                      style={{ color: `${col}90` }}>
                      <FragmentIcon size={9} color={col} />
                      {potential.toLocaleString()} potential
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="absolute top-3 left-3 flex items-center gap-1.5">
              <div style={{
                width: "6px", height: "6px", borderRadius: "50%",
                background: phase === "running" ? col : phase === "placing" ? "#facc15" : "rgba(255,255,255,0.15)",
                boxShadow: phase === "running" ? `0 0 8px ${col}` : "none",
                animation: phase === "running" ? "pulse-dot 1.5s ease-in-out infinite" : "none",
              }} />
              <span className="font-mono text-[0.52rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>
                {phase === "idle" && "Awaiting Bet"}
                {phase === "placing" && "Connecting..."}
                {phase === "running" && "In Flight"}
                {phase === "result" && (result?.won ? "Cashed Out" : "Crashed")}
              </span>
            </div>
          </div>

          {phase === "running" && (
            <button onClick={() => { primeAudio(); cashOutNow(); }}
              className="w-full font-mono tracking-[4px] uppercase py-4 flex items-center justify-center gap-2.5 transition-all active:scale-[0.98]"
              style={{
                fontSize: "0.78rem",
                background: `${col}15`,
                border: `2px solid ${col}`,
                color: col, cursor: "pointer",
                boxShadow: `0 0 28px ${col}35`,
                animation: "pulse-border 1.2s ease-in-out infinite",
              }}>
              <Zap size={15} />
              Cash Out {multiplier.toFixed(2)}× — {potential.toLocaleString()} Fossils
            </button>
          )}

          {history.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[0.52rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>Last:</span>
              {history.map((h, i) => (
                <span key={i} className="font-mono text-[0.6rem] px-2 py-0.5" style={{
                  background: h.crashPoint < 2 ? "rgba(244,63,94,0.08)" : h.crashPoint < 5 ? "rgba(250,204,21,0.06)" : "rgba(90,170,48,0.08)",
                  border: `1px solid ${h.crashPoint < 2 ? "rgba(244,63,94,0.2)" : h.crashPoint < 5 ? "rgba(250,204,21,0.15)" : "rgba(90,170,48,0.2)"}`,
                  color: h.crashPoint < 2 ? "#f43f5e" : h.crashPoint < 5 ? "#facc15" : "#5aaa30",
                }}>
                  {h.crashPoint.toFixed(2)}×
                </span>
              ))}
            </div>
          )}
        </div>

        <div style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(3,5,2,0.98)", padding: "22px" }}
          className="flex flex-col gap-4">
          <p className="font-mono text-[0.54rem] tracking-[4px] uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>
            // Bet Controls
          </p>
          <AmountRow amount={amount} setAmount={setAmount} disabled={phase !== "idle"} balance={user?.fragments ?? 0} />

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="font-mono text-[0.54rem] tracking-[3px] uppercase" style={{ color: "rgba(255,255,255,0.22)" }}>Auto Cash Out</p>
              <button onClick={() => setAutoCashout(v => !v)}
                className="flex items-center gap-1.5 font-mono text-[0.58rem] tracking-[1px] px-2 py-1 transition-all"
                style={{
                  background: autoCashout ? "rgba(90,170,48,0.1)" : "rgba(255,255,255,0.03)",
                  border: `1px solid ${autoCashout ? "rgba(90,170,48,0.35)" : "rgba(255,255,255,0.07)"}`,
                  color: autoCashout ? "#5aaa30" : "rgba(255,255,255,0.3)",
                }}>
                <Target size={9} />
                {autoCashout ? "On" : "Off"}
              </button>
            </div>
            {autoCashout && (
              <input type="number" value={autoCashoutAt} min={1.1} max={1000} step={0.1}
                onChange={e => setAutoAt(Math.max(1.1, Number(e.target.value) || 1.1))}
                disabled={phase !== "idle"}
                className="w-full font-mono text-[0.85rem] px-3 py-2 bg-transparent outline-none"
                style={{ border: "1px solid rgba(90,170,48,0.2)", color: "#5aaa30" }}
                placeholder="e.g. 2.00" />
            )}
          </div>

          <div className="mt-auto">
            {phase === "idle" && (
              <button onClick={placeBet} disabled={!user || user.fragments < amount}
                className="w-full font-mono text-[0.73rem] tracking-[3px] uppercase py-3.5 flex items-center justify-center gap-2 transition-all"
                style={{
                  background: (user?.fragments ?? 0) >= amount ? "rgba(90,170,48,0.1)" : "rgba(255,255,255,0.02)",
                  border: `1px solid ${(user?.fragments ?? 0) >= amount ? "rgba(90,170,48,0.4)" : "rgba(255,255,255,0.06)"}`,
                  color: (user?.fragments ?? 0) >= amount ? "#5aaa30" : "rgba(255,255,255,0.2)",
                  cursor: (user?.fragments ?? 0) >= amount ? "pointer" : "not-allowed",
                }}>
                <TrendingUp size={13} /> Bet {amount.toLocaleString()} Fossils
              </button>
            )}
            {(phase === "placing" || phase === "running" || phase === "result") && (
              <div className="w-full font-mono text-[0.73rem] tracking-[3px] uppercase py-3.5 flex items-center justify-center gap-2"
                style={{ border: "1px solid rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.2)" }}>
                <RefreshCw size={12} className="animate-spin" />
                {phase === "placing" ? "Connecting..." : phase === "running" ? "In flight..." : "Resetting..."}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/5">
            {[
              "Multiplier rises automatically from 1×",
              "Cash out before the crash to win",
              "Crash point is random and sealed",
              autoCashout ? `Auto cash out set at ${autoCashoutAt.toFixed(2)}×` : "Or enable auto cash out",
            ].map((s, i) => (
              <div key={i} className="flex items-start gap-2 mb-1.5">
                <div className="w-1 h-1 rounded-full mt-1.5 flex-shrink-0" style={{ background: "rgba(90,170,48,0.3)" }} />
                <p className="font-mono text-[0.57rem] leading-relaxed" style={{ color: "rgba(255,255,255,0.2)" }}>{s}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// MINES GAME
// ══════════════════════════════════════════════════════════════════════════════

const MINES_PRESETS = [1, 3, 5, 7, 10, 15, 20];

type MinesCellState = "hidden" | "safe" | "mine";
interface MinesCell {
  state: MinesCellState;
  multiAtReveal?: number;
}

type MinesHistEntry = { won: boolean; amount: number; payout: number; mines: number; revealed: number };

function minesClientMultiplier(total: number, mines: number, revealed: number): number {
  if (revealed === 0) return 1.0;
  let prob = 1.0;
  for (let i = 0; i < revealed; i++) {
    prob *= (total - mines - i) / (total - i);
  }
  return Math.floor((0.97 / prob) * 100) / 100;
}

function MinesGame() {
  const { user, updateProfile } = useAuthStore();
  const setFossils = (f: number) => updateProfile({ fragments: f });

  const [amount, setAmount]         = useState(100);
  const [minesCount, setMinesCount] = useState(3);
  const [phase, setPhase]           = useState<MinesPhase>("idle");
  const [cells, setCells]           = useState<MinesCell[]>(Array.from({ length: 25 }, () => ({ state: "hidden" as MinesCellState })));
  const [revealedCount, setRevealedCount] = useState(0);
  const [multiplier, setMultiplier] = useState(1.0);
  const [revealing, setRevealing]   = useState(false);
  const [roundId, setRoundId]       = useState<string | null>(null);
  const [resultInfo, setResultInfo] = useState<{ won: boolean; payout: number; net: number; minePositions: number[] } | null>(null);
  const [history, setHistory]       = useState<MinesHistEntry[]>([]);

  const wins   = history.filter(h => h.won).length;
  const losses = history.filter(h => !h.won).length;
  const net    = history.reduce((s, h) => s + (h.won ? h.payout - h.amount : -h.amount), 0);

  function resetMinesState() {
    setCells(Array.from({ length: 25 }, () => ({ state: "hidden" as MinesCellState })));
    setRevealedCount(0);
    setMultiplier(1.0);
    setRevealing(false);
    setRoundId(null);
    setResultInfo(null);
  }

  async function startGame() {
    if (phase !== "idle") return;
    if (!user || user.fragments < amount) { toast.error("Insufficient Fossils"); return; }
    setPhase("starting");
    resetMinesState();
    try {
      const data = await api.post<{ roundId: string; newBalance: number }>(
        "/games/mines/start", { amount, minesCount }
      );
      setFossils(data.newBalance);
      setRoundId(data.roundId);
      setPhase("playing");
    } catch (e: unknown) {
      const msg = (e as Error).message ?? "";
      if (msg === "round_already_active") {
        // Auto-cancel stale round then retry once
        try {
          toast("Cancelling previous game...", { duration: 1500 });
          await api.post<{ ok: boolean; cancelled: boolean; balance?: number }>("/games/mines/cancel");
          const data = await api.post<{ roundId: string; newBalance: number }>(
            "/games/mines/start", { amount, minesCount }
          );
          setFossils(data.newBalance);
          setRoundId(data.roundId);
          setPhase("playing");
        } catch {
          setPhase("idle");
          toast.error("Could not start game. Try again.");
        }
      } else {
        setPhase("idle");
        toast.error(friendlyError(msg));
      }
    }
  }

  async function revealCell(idx: number) {
    if (phase !== "playing" || revealing || cells[idx].state !== "hidden" || !roundId) return;
    setRevealing(true);
    try {
      const data = await api.post<
        | { mine: true; minePositions: number[]; newBalance: number }
        | { mine: false; revealed: number; multiplier: number }
      >("/games/mines/reveal", { roundId, cellIndex: idx });

      if (data.mine) {
        const minePos = (data as { mine: true; minePositions: number[]; newBalance: number }).minePositions;
        setCells(prev => prev.map((c, i) => {
          if (i === idx) return { state: "mine" };
          if (minePos.includes(i) && c.state === "hidden") return { state: "mine" };
          return c;
        }));
        setFossils((data as { mine: true; minePositions: number[]; newBalance: number }).newBalance);
        setResultInfo({ won: false, payout: 0, net: -amount, minePositions: minePos });
        setHistory(h => [{ won: false, amount, payout: 0, mines: minesCount, revealed: revealedCount }, ...h].slice(0, 30));
        setPhase("result");
        toast.error(`Mine hit! Lost ${amount.toLocaleString()} Fossils`);
        setTimeout(() => { setPhase("idle"); resetMinesState(); }, 3500);
      } else {
        const safeData = data as { mine: false; revealed: number; multiplier: number };
        const newMulti = safeData.multiplier;
        const newRevealed = safeData.revealed;
        setCells(prev => prev.map((c, i) => i === idx ? { state: "safe", multiAtReveal: newMulti } : c));
        setRevealedCount(newRevealed);
        setMultiplier(newMulti);
      }
    } catch (e: unknown) {
      const msg = (e as Error).message ?? "";
      if (msg === "round_not_found") {
        setPhase("idle");
        resetMinesState();
        toast.error("Session expired — start a new game.");
      } else {
        toast.error(friendlyError(msg));
      }
    } finally {
      setRevealing(false);
    }
  }

  async function cashOut() {
    if (phase !== "playing" || !roundId || revealedCount === 0) return;
    setPhase("cashingout");
    try {
      const data = await api.post<{
        payout: number; net: number; newBalance: number; multiplier: number; minePositions: number[];
      }>("/games/mines/cashout", { roundId });
      setFossils(data.newBalance);
      setCells(prev => prev.map((c, i) => {
        if (data.minePositions.includes(i) && c.state === "hidden") return { state: "mine" };
        return c;
      }));
      setResultInfo({ won: true, payout: data.payout, net: data.net, minePositions: data.minePositions });
      setHistory(h => [{ won: true, amount, payout: data.payout, mines: minesCount, revealed: revealedCount }, ...h].slice(0, 30));
      setPhase("result");
      toast.success(`Cashed out ${data.multiplier.toFixed(2)}× — +${data.payout.toLocaleString()} Fossils!`);
      setTimeout(() => { setPhase("idle"); resetMinesState(); }, 3500);
    } catch (e: unknown) {
      const msg = (e as Error).message ?? "";
      if (msg === "round_not_found") {
        setPhase("idle");
        resetMinesState();
        toast.error("Session expired — start a new game.");
      } else {
        setPhase("playing");
        toast.error(friendlyError(msg));
      }
    }
  }

  const nextMulti = minesClientMultiplier(25, minesCount, revealedCount + 1);
  const currentPayout = phase === "playing" ? Math.floor(amount * multiplier) : 0;

  return (
    <div className="flex flex-col gap-4" style={{ border: "1px solid rgba(245,158,11,0.08)", padding: "1px" }}>
      <SessionStats wins={wins} losses={losses} net={net} />

      <div className="grid lg:grid-cols-[1fr_300px] gap-4">
        {/* Grid */}
        <div style={{ border: "1px solid rgba(245,158,11,0.1)", background: "rgba(3,5,2,0.98)", padding: "20px" }}>
          {/* Multiplier display */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-mono text-[0.52rem] tracking-[3px] uppercase mb-0.5" style={{ color: "rgba(245,158,11,0.5)" }}>
                Multiplier
              </p>
              <p className="font-heading tabular-nums" style={{
                fontSize: "2.2rem", color: "#f59e0b",
                textShadow: phase === "playing" ? "0 0 30px rgba(245,158,11,0.5)" : "none",
              }}>
                {multiplier.toFixed(2)}×
              </p>
            </div>
            {phase === "playing" && revealedCount > 0 && (
              <div className="text-right">
                <p className="font-mono text-[0.52rem] tracking-[3px] uppercase mb-0.5" style={{ color: "rgba(245,158,11,0.4)" }}>
                  Next reveal
                </p>
                <p className="font-mono text-[0.75rem] font-bold" style={{ color: "rgba(245,158,11,0.7)" }}>
                  {nextMulti.toFixed(2)}×
                </p>
                <p className="font-mono text-[0.58rem]" style={{ color: "rgba(255,255,255,0.2)" }}>
                  {Math.floor(amount * nextMulti).toLocaleString()} Fossils
                </p>
              </div>
            )}
            {phase === "result" && resultInfo && (
              <div className="text-right">
                <p className="font-mono text-[0.65rem] font-bold tracking-[1px]"
                  style={{ color: resultInfo.won ? "#5aaa30" : "#f43f5e" }}>
                  {resultInfo.won ? `+${resultInfo.payout.toLocaleString()}` : `-${amount.toLocaleString()}`}
                </p>
                <p className="font-mono text-[0.52rem]" style={{ color: "rgba(255,255,255,0.2)" }}>
                  {resultInfo.won ? "Cashed out" : "Mine hit"}
                </p>
              </div>
            )}
          </div>

          {/* 5×5 Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "6px" }}>
            {cells.map((cell, i) => {
              const canClick = phase === "playing" && !revealing && cell.state === "hidden";
              return (
                <button
                  key={i}
                  onClick={() => revealCell(i)}
                  disabled={!canClick}
                  style={{
                    aspectRatio: "1",
                    background: cell.state === "safe"
                      ? "rgba(245,158,11,0.12)"
                      : cell.state === "mine"
                      ? "rgba(239,68,68,0.12)"
                      : "rgba(255,255,255,0.03)",
                    border: cell.state === "safe"
                      ? "1px solid rgba(245,158,11,0.45)"
                      : cell.state === "mine"
                      ? "1px solid rgba(239,68,68,0.45)"
                      : "1px solid rgba(255,255,255,0.07)",
                    boxShadow: cell.state === "safe"
                      ? "0 0 12px rgba(245,158,11,0.2), inset 0 0 12px rgba(245,158,11,0.08)"
                      : cell.state === "mine"
                      ? "0 0 12px rgba(239,68,68,0.2)"
                      : "none",
                    cursor: canClick ? "pointer" : "default",
                    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                    gap: "2px",
                    clipPath: "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)",
                    animation: cell.state !== "hidden" ? "mine-pop 0.25s ease-out" : "none",
                    transition: "background 0.15s, border 0.15s, box-shadow 0.15s",
                  }}>
                  {cell.state === "hidden" && (
                    <span className="font-mono text-[0.65rem]" style={{ color: canClick ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.07)" }}>?</span>
                  )}
                  {cell.state === "safe" && (
                    <>
                      <span style={{ color: "#f59e0b", fontSize: "1.1rem" }}>◆</span>
                      {cell.multiAtReveal && (
                        <span className="font-mono" style={{ fontSize: "0.45rem", color: "rgba(245,158,11,0.6)" }}>
                          {cell.multiAtReveal.toFixed(2)}×
                        </span>
                      )}
                    </>
                  )}
                  {cell.state === "mine" && (
                    <Skull size={16} style={{ color: "#ef4444" }} />
                  )}
                </button>
              );
            })}
          </div>

          {/* Cash Out button */}
          {phase === "playing" && revealedCount > 0 && (
            <button onClick={cashOut}
              className="w-full mt-4 font-mono tracking-[3px] uppercase py-3.5 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              style={{
                fontSize: "0.72rem",
                background: "rgba(245,158,11,0.12)",
                border: "2px solid rgba(245,158,11,0.6)",
                color: "#f59e0b", cursor: "pointer",
                boxShadow: "0 0 20px rgba(245,158,11,0.2)",
                animation: "pulse-border 1.4s ease-in-out infinite",
              }}>
              <Bomb size={13} />
              Cash Out — {currentPayout.toLocaleString()} Fossils ({multiplier.toFixed(2)}×)
            </button>
          )}
        </div>

        {/* Controls */}
        <div style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(3,5,2,0.98)", padding: "22px" }}
          className="flex flex-col gap-4">
          <p className="font-mono text-[0.54rem] tracking-[4px] uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>
            // Mines Controls
          </p>

          <div>
            <p className="font-mono text-[0.54rem] tracking-[3px] uppercase mb-2" style={{ color: "rgba(255,255,255,0.22)" }}>
              Mines Count
            </p>
            <div className="flex gap-1.5 flex-wrap">
              {MINES_PRESETS.map(n => (
                <button key={n} disabled={phase !== "idle"}
                  onClick={() => setMinesCount(n)}
                  className="font-mono text-[0.6rem] tracking-[0.5px] px-2.5 py-1.5 transition-all"
                  style={{
                    background: minesCount === n ? "rgba(245,158,11,0.12)" : "rgba(255,255,255,0.03)",
                    border: `1px solid ${minesCount === n ? "rgba(245,158,11,0.4)" : "rgba(255,255,255,0.07)"}`,
                    color: minesCount === n ? "#f59e0b" : "rgba(255,255,255,0.3)",
                    cursor: phase !== "idle" ? "not-allowed" : "pointer",
                  }}>
                  {n}
                </button>
              ))}
            </div>
          </div>

          <AmountRow amount={amount} setAmount={setAmount} disabled={phase !== "idle"} balance={user?.fragments ?? 0} />

          {/* Potential payout preview */}
          {phase === "idle" && (
            <div style={{ background: "rgba(245,158,11,0.04)", border: "1px solid rgba(245,158,11,0.1)", padding: "10px 12px" }}>
              <p className="font-mono text-[0.52rem] tracking-[2px] uppercase mb-1.5" style={{ color: "rgba(245,158,11,0.4)" }}>
                First safe reveal
              </p>
              <div className="flex items-center gap-1.5">
                <FragmentIcon size={9} color="#f59e0b" />
                <span className="font-mono text-[0.72rem] font-bold" style={{ color: "#f59e0b" }}>
                  {Math.floor(amount * minesClientMultiplier(25, minesCount, 1)).toLocaleString()}
                </span>
                <span className="font-mono text-[0.52rem]" style={{ color: "rgba(245,158,11,0.4)" }}>
                  ({minesClientMultiplier(25, minesCount, 1).toFixed(2)}×)
                </span>
              </div>
            </div>
          )}

          <button
            onClick={startGame}
            disabled={phase !== "idle" || (user?.fragments ?? 0) < amount}
            className="w-full font-mono text-[0.73rem] tracking-[3px] uppercase py-3.5 flex items-center justify-center gap-2 transition-all"
            style={{
              background: phase !== "idle" || (user?.fragments ?? 0) < amount ? "rgba(255,255,255,0.02)" : "rgba(245,158,11,0.1)",
              border: `1px solid ${phase !== "idle" || (user?.fragments ?? 0) < amount ? "rgba(255,255,255,0.06)" : "rgba(245,158,11,0.4)"}`,
              color: phase !== "idle" || (user?.fragments ?? 0) < amount ? "rgba(255,255,255,0.2)" : "#f59e0b",
              cursor: phase !== "idle" || (user?.fragments ?? 0) < amount ? "not-allowed" : "pointer",
            }}>
            {phase === "starting"
              ? <><RefreshCw size={12} className="animate-spin" /> Starting...</>
              : phase === "cashingout"
              ? <><RefreshCw size={12} className="animate-spin" /> Cashing out...</>
              : phase === "result"
              ? <><RefreshCw size={12} className="animate-spin" /> Resetting...</>
              : phase === "playing"
              ? <><Bomb size={13} /> In progress...</>
              : <><Bomb size={13} /> Start — {amount.toLocaleString()} Fossils</>}
          </button>

          {history.length > 0 && (
            <div className="pt-3 border-t border-white/5">
              <p className="font-mono text-[0.52rem] tracking-[3px] uppercase mb-2" style={{ color: "rgba(255,255,255,0.15)" }}>
                Recent games
              </p>
              <div className="flex flex-col gap-1 max-h-[100px] overflow-y-auto" style={{ scrollbarWidth: "none" }}>
                {history.slice(0, 6).map((h, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Bomb size={8} style={{ color: h.won ? "#f59e0b" : "#f43f5e", flexShrink: 0 }} />
                    <span className="font-mono text-[0.56rem] flex-1" style={{ color: "rgba(255,255,255,0.2)" }}>
                      {h.mines}💣 · {h.revealed} safe
                    </span>
                    <span className="font-mono text-[0.6rem] font-bold" style={{ color: h.won ? "#f59e0b" : "#f43f5e" }}>
                      {h.won ? `+${h.payout.toLocaleString()}` : `-${h.amount.toLocaleString()}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// COINFLIP GAME
// ══════════════════════════════════════════════════════════════════════════════

type FlipHistEntry = { side: FlipSide; result: FlipSide; won: boolean; amount: number; payout: number };

function CoinflipGame() {
  const { user, updateProfile } = useAuthStore();
  const setFossils = (f: number) => updateProfile({ fragments: f });

  const [amount, setAmount]     = useState(100);
  const [side, setSide]         = useState<FlipSide>("dino");
  const [phase, setPhase]       = useState<FlipPhase>("idle");
  const [flipResult, setResult] = useState<{ result: FlipSide; won: boolean; payout: number; net: number } | null>(null);
  const [history, setHistory]   = useState<FlipHistEntry[]>([]);
  const [displaySide, setDisplaySide] = useState<FlipSide>("dino");

  const wins   = history.filter(h => h.won).length;
  const losses = history.filter(h => !h.won).length;
  const net    = history.reduce((s, h) => s + (h.won ? h.payout - h.amount : -h.amount), 0);

  async function flip() {
    if (phase !== "idle") return;
    if (!user || user.fragments < amount) { toast.error("Insufficient Fossils"); return; }
    primeAudio();
    setPhase("flipping");
    setResult(null);

    try {
      const [data] = await Promise.all([
        api.post<{ result: FlipSide; won: boolean; payout: number; net: number; newBalance: number }>(
          "/games/coinflip", { amount, side }
        ),
        delay(1400),
      ]);

      setFossils(data.newBalance);
      setDisplaySide(data.result);
      setResult(data);
      setHistory(h => [{ side, result: data.result, won: data.won, amount, payout: data.payout }, ...h].slice(0, 50));
      setPhase("result");

      if (data.won) toast.success(`+${data.payout.toLocaleString()} Fossils!`);
      else toast.error(`-${amount.toLocaleString()} Fossils`);

      setTimeout(() => { setPhase("idle"); setResult(null); setDisplaySide(side); }, 2500);
    } catch (e: unknown) {
      setPhase("idle");
      toast.error(friendlyError((e as Error).message ?? ""));
    }
  }

  // Keep displaySide synced when idle
  useEffect(() => {
    if (phase === "idle") setDisplaySide(side);
  }, [side, phase]);

  const last12 = history.slice(0, 12);

  return (
    <div className="flex flex-col gap-4" style={{ border: "1px solid rgba(0,229,255,0.08)", padding: "1px" }}>
      <SessionStats wins={wins} losses={losses} net={net} />

      <div className="grid lg:grid-cols-[1fr_300px] gap-4">
        {/* Coin display */}
        <div style={{ border: "1px solid rgba(0,229,255,0.1)", background: "rgba(3,5,2,0.98)", padding: "28px" }}
          className="flex flex-col items-center justify-center gap-5">

          {/* Big coin */}
          <div style={{
            width: "160px", height: "160px", borderRadius: "50%",
            background: phase === "flipping"
              ? "linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 100%)"
              : displaySide === "dino"
              ? "linear-gradient(135deg, rgba(90,170,48,0.2) 0%, rgba(90,170,48,0.05) 100%)"
              : "linear-gradient(135deg, rgba(212,82,10,0.2) 0%, rgba(212,82,10,0.05) 100%)",
            border: `3px solid ${
              phase === "flipping" ? "rgba(255,255,255,0.1)"
              : displaySide === "dino" ? "rgba(90,170,48,0.5)"
              : "rgba(212,82,10,0.5)"
            }`,
            boxShadow: phase === "flipping"
              ? "none"
              : displaySide === "dino"
              ? "0 0 40px rgba(90,170,48,0.25), inset 0 0 30px rgba(90,170,48,0.05)"
              : "0 0 40px rgba(212,82,10,0.25), inset 0 0 30px rgba(212,82,10,0.05)",
            display: "flex", alignItems: "center", justifyContent: "center",
            flexDirection: "column", gap: "4px",
            animation: phase === "flipping" ? "coinflip-spin 0.35s linear infinite" : "none",
            transition: "background 0.3s, border 0.3s, box-shadow 0.3s",
          }}>
            {phase === "flipping" ? (
              <RefreshCw size={28} style={{ color: "rgba(255,255,255,0.15)" }} className="animate-spin" />
            ) : displaySide === "dino" ? (
              <>
                <span style={{ fontSize: "3rem", lineHeight: 1 }}>🦕</span>
                <span className="font-mono text-[0.55rem] tracking-[2px] uppercase" style={{ color: "rgba(90,170,48,0.6)" }}>Dino</span>
              </>
            ) : (
              <>
                <span style={{ fontSize: "2.5rem", color: "#d4520a", lineHeight: 1 }}>◆</span>
                <span className="font-mono text-[0.55rem] tracking-[2px] uppercase" style={{ color: "rgba(212,82,10,0.6)" }}>Fossil</span>
              </>
            )}
          </div>

          {/* Result overlay */}
          {phase === "result" && flipResult && (
            <div className="text-center">
              <p className="font-mono text-[0.75rem] tracking-[2px] uppercase font-bold"
                style={{ color: flipResult.won ? "#5aaa30" : "#f43f5e" }}>
                {flipResult.won ? "You Won!" : "You Lost"}
              </p>
              <div className="flex items-center justify-center gap-1.5 mt-1">
                <FragmentIcon size={11} color={flipResult.won ? "#5aaa30" : "#f43f5e"} />
                <span className="font-mono text-[0.85rem] font-bold"
                  style={{ color: flipResult.won ? "#5aaa30" : "rgba(255,255,255,0.25)" }}>
                  {flipResult.won ? `+${flipResult.payout.toLocaleString()}` : `-${amount.toLocaleString()}`}
                </span>
              </div>
            </div>
          )}

          {phase === "flipping" && (
            <p className="font-mono text-[0.58rem] tracking-[3px] uppercase" style={{ color: "rgba(0,229,255,0.4)", animation: "pulse-dot 0.8s ease-in-out infinite" }}>
              Flipping...
            </p>
          )}

          {/* History dots */}
          {last12.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              {last12.map((h, i) => (
                <div key={i} style={{
                  width: "12px", height: "12px", borderRadius: "50%",
                  background: h.result === "dino" ? "#5aaa30" : "#d4520a",
                  border: `1px solid ${h.result === "dino" ? "rgba(90,170,48,0.5)" : "rgba(212,82,10,0.5)"}`,
                  boxShadow: i === 0 ? `0 0 6px ${h.result === "dino" ? "rgba(90,170,48,0.5)" : "rgba(212,82,10,0.5)"}` : "none",
                  opacity: Math.max(0.25, 1 - i * 0.065),
                }} />
              ))}
            </div>
          )}
        </div>

        {/* Controls */}
        <div style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(3,5,2,0.98)", padding: "22px" }}
          className="flex flex-col gap-4">
          <p className="font-mono text-[0.54rem] tracking-[4px] uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>
            // Choose Side
          </p>

          <div className="grid grid-cols-2 gap-3">
            {([
              { id: "dino" as FlipSide, label: "Dino", symbol: "🦕", color: "#5aaa30", border: "rgba(90,170,48,0.4)", glow: "rgba(90,170,48,0.15)" },
              { id: "fossil" as FlipSide, label: "Fossil", symbol: "◆", color: "#d4520a", border: "rgba(212,82,10,0.4)", glow: "rgba(212,82,10,0.15)" },
            ] as const).map(opt => {
              const active = side === opt.id;
              return (
                <button key={opt.id}
                  disabled={phase !== "idle"}
                  onClick={() => { if (phase !== "idle") return; setSide(opt.id); playUIClick(); }}
                  className="transition-all relative"
                  style={{
                    padding: "18px 10px 14px",
                    background: active ? opt.glow : "rgba(255,255,255,0.02)",
                    border: `1px solid ${active ? opt.border : "rgba(255,255,255,0.06)"}`,
                    boxShadow: active ? `0 0 18px ${opt.glow}, inset 0 0 18px ${opt.glow}` : "none",
                    cursor: phase !== "idle" ? "not-allowed" : "pointer",
                  }}>
                  <p style={{ fontSize: opt.id === "dino" ? "2rem" : "1.6rem", lineHeight: 1, color: opt.id === "fossil" ? opt.color : undefined, marginBottom: "8px" }}>
                    {opt.symbol}
                  </p>
                  <p className="font-mono text-[0.7rem] font-bold tracking-[1px]"
                    style={{ color: active ? "#fff" : "rgba(255,255,255,0.35)" }}>{opt.label}</p>
                  <p className="font-mono text-[0.55rem] mt-0.5"
                    style={{ color: active ? opt.color : "rgba(255,255,255,0.18)" }}>49% · 2×</p>
                  {active && (
                    <div className="absolute bottom-0 left-0 right-0 h-[2px]"
                      style={{ background: opt.color, boxShadow: `0 0 8px ${opt.glow}` }} />
                  )}
                </button>
              );
            })}
          </div>

          <AmountRow amount={amount} setAmount={setAmount} disabled={phase !== "idle"} balance={user?.fragments ?? 0} />

          <div style={{ background: "rgba(0,229,255,0.03)", border: "1px solid rgba(0,229,255,0.08)", padding: "10px 12px" }}>
            <p className="font-mono text-[0.52rem] tracking-[2px] uppercase mb-1" style={{ color: "rgba(0,229,255,0.4)" }}>
              Potential win
            </p>
            <div className="flex items-center gap-1.5">
              <FragmentIcon size={9} color="#00e5ff" />
              <span className="font-mono text-[0.72rem] font-bold" style={{ color: "#00e5ff" }}>
                {(amount * 2).toLocaleString()}
              </span>
              <span className="font-mono text-[0.52rem]" style={{ color: "rgba(0,229,255,0.35)" }}>2× payout</span>
            </div>
          </div>

          <button onClick={flip}
            disabled={phase !== "idle" || (user?.fragments ?? 0) < amount}
            className="w-full font-mono text-[0.73rem] tracking-[3px] uppercase py-3.5 flex items-center justify-center gap-2 transition-all"
            style={{
              background: phase !== "idle" || (user?.fragments ?? 0) < amount ? "rgba(255,255,255,0.02)" : "rgba(0,229,255,0.07)",
              border: `1px solid ${phase !== "idle" || (user?.fragments ?? 0) < amount ? "rgba(255,255,255,0.06)" : "rgba(0,229,255,0.35)"}`,
              color: phase !== "idle" || (user?.fragments ?? 0) < amount ? "rgba(255,255,255,0.2)" : "#00e5ff",
              cursor: phase !== "idle" || (user?.fragments ?? 0) < amount ? "not-allowed" : "pointer",
            }}>
            {phase === "flipping"
              ? <><RefreshCw size={12} className="animate-spin" /> Flipping...</>
              : phase === "result"
              ? <><RefreshCw size={12} className="animate-spin" /> Resetting...</>
              : <><Coins size={13} /> Flip — {amount.toLocaleString()} Fossils</>}
          </button>

          {history.length > 0 && (
            <div className="pt-3 border-t border-white/5">
              <p className="font-mono text-[0.52rem] tracking-[3px] uppercase mb-2" style={{ color: "rgba(255,255,255,0.15)" }}>
                Recent flips
              </p>
              <div className="flex flex-col gap-1 max-h-[100px] overflow-y-auto" style={{ scrollbarWidth: "none" }}>
                {history.slice(0, 6).map((h, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span style={{ fontSize: "0.7rem", flexShrink: 0 }}>{h.result === "dino" ? "🦕" : "◆"}</span>
                    <span className="font-mono text-[0.58rem] flex-1" style={{ color: "rgba(255,255,255,0.2)" }}>
                      {h.side} → {h.result}
                    </span>
                    <span className="font-mono text-[0.6rem] font-bold" style={{ color: h.won ? "#5aaa30" : "#f43f5e" }}>
                      {h.won ? `+${h.payout.toLocaleString()}` : `-${h.amount.toLocaleString()}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PAGE
// ══════════════════════════════════════════════════════════════════════════════

export default function GamesPage() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState<Tab>("roll");

  const meta = GAME_META[tab];

  useEffect(() => { document.title = "Games | The Pit"; }, []);

  return (
    <AppLayout>
      <style>{GAMES_CSS}</style>

      {/* Header */}
      <div className="relative mb-5 overflow-hidden flex items-center justify-between flex-wrap gap-4 px-7 py-5" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%)",
        background: `linear-gradient(125deg, ${meta.color}12 0%, rgba(6,9,4,0.93) 65%)`,
        border: `1px solid ${meta.color}18`,
        transition: "background 0.3s, border 0.3s",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: `linear-gradient(90deg, ${meta.color} 0%, ${meta.color}cc 18%, ${meta.color}18 55%, transparent 100%)`,
          boxShadow: `0 0 12px ${meta.color}55`,
          transition: "background 0.3s, box-shadow 0.3s",
        }} />
        <div>
          <p className="font-mono text-[0.6rem] tracking-[5px] uppercase mb-1" style={{ color: `${meta.color}a0`, transition: "color 0.3s" }}>
            // Casino
          </p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase"
            style={{ fontSize: "clamp(1.6rem, 3vw, 2.4rem)", color: "var(--text-1)" }}>
            Games
          </h1>
        </div>
        {user && (
          <div className="flex items-center gap-2 px-4 py-2 font-mono text-[0.72rem]" style={{
            background: `${meta.color}0a`,
            border: `1px solid ${meta.color}28`,
            transition: "background 0.3s, border 0.3s",
          }}>
            <FragmentIcon size={13} color={meta.color} />
            <span style={{ color: meta.color, fontWeight: 700, transition: "color 0.3s" }}>{user.fragments.toLocaleString()}</span>
            <span style={{ color: `${meta.color}60`, letterSpacing: "2px", fontSize: "0.58rem" }}>FOSSILS</span>
          </div>
        )}
      </div>

      {/* Game selector — 4-card grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.02) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}>
        {(Object.entries(GAME_META) as [Tab, typeof GAME_META[Tab]][]).map(([id, m]) => {
          const Icon    = m.icon;
          const active  = tab === id;
          return (
            <button key={id} onClick={() => setTab(id)}
              className="text-left transition-all relative"
              style={{
                padding: "16px",
                background: active ? `${m.color}0d` : "rgba(255,255,255,0.02)",
                border: `1px solid ${active ? `${m.color}38` : "rgba(255,255,255,0.06)"}`,
                boxShadow: active ? `0 0 24px ${m.color}18, inset 0 0 24px ${m.color}06` : "none",
                clipPath: active ? "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)" : "none",
                cursor: "pointer",
              }}>
              {active && (
                <div className="absolute top-0 left-0 right-0 h-[2px]"
                  style={{ background: `linear-gradient(90deg, ${m.color}, ${m.color}44)`, boxShadow: `0 0 8px ${m.color}60` }} />
              )}
              <div className="flex items-center gap-2 mb-2">
                <Icon size={14} style={{ color: active ? m.color : "rgba(255,255,255,0.25)", transition: "color 0.2s" }} />
                <span className="font-mono text-[0.67rem] tracking-[1.5px] uppercase font-bold"
                  style={{ color: active ? "#fff" : "rgba(255,255,255,0.35)" }}>{m.label}</span>
              </div>
              <p className="font-mono text-[0.54rem] mb-1.5" style={{ color: "rgba(255,255,255,0.2)" }}>{m.desc}</p>
              <p className="font-mono text-[0.58rem] font-bold" style={{ color: active ? m.color : "rgba(255,255,255,0.18)" }}>
                {m.odds}
              </p>
            </button>
          );
        })}
      </div>

      {/* Game panels */}
      <div style={{
        backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.02) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      }}>
        {tab === "roll"     && <RollGame />}
        {tab === "crash"    && <CrashGame />}
        {tab === "mines"    && <MinesGame />}
        {tab === "coinflip" && <CoinflipGame />}
      </div>
    </AppLayout>
  );
}
