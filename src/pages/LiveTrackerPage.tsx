import { useEffect } from "react";
import {
  Wifi, WifiOff, RefreshCw, TrendingUp, Droplets, Zap, Heart,
  Users, AlertCircle, Link as LinkIcon, Star, Dna, ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useTrackerSocket, type PlayerDino } from "@/hooks/useTrackerSocket";
import { useAuthStore } from "@/stores/authStore";

// ── helpers ────────────────────────────────────────────────────────────────────

function timeSince(ts: number) {
  if (!ts) return "—";
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 5)  return "just now";
  if (s < 60) return `${s}s ago`;
  return `${Math.floor(s / 60)}m ago`;
}

function pct(v: number, max: number) { return max > 0 ? Math.min(100, Math.round((v / max) * 100)) : 0; }

// ── stat bar ──────────────────────────────────────────────────────────────────

const TRACKER_CSS = `
  @keyframes bar-fill { from { width: 0% } }
  @keyframes pulse-dot {
    0%,100% { opacity:1; transform:scale(1); }
    50%      { opacity:0.4; transform:scale(0.85); }
  }
  @keyframes prime-glow {
    0%,100% { box-shadow: 0 0 10px rgba(255,215,0,0.5), 0 0 24px rgba(255,215,0,0.18); }
    50%      { box-shadow: 0 0 22px rgba(255,215,0,0.85), 0 0 50px rgba(255,215,0,0.3); }
  }
  @keyframes scan-line {
    0%   { top: -4px; }
    100% { top: 100%; }
  }
  @keyframes panel-rise {
    from { transform: translateY(12px); opacity: 0; }
    to   { transform: translateY(0);    opacity: 1; }
  }
`;

function StatBar({
  label, value, max, color, icon: Icon, unit = "%", decimals = 0,
}: {
  label: string; value: number; max: number; color: string;
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
  unit?: string; decimals?: number;
}) {
  const p   = pct(value, max);
  const disp = unit === "hp"
    ? `${Math.round(value).toLocaleString()} / ${Math.round(max).toLocaleString()} HP`
    : `${value.toFixed(decimals)}${unit}`;

  return (
    <div style={{ padding: "12px 14px", background: "rgba(255,255,255,0.018)", border: "1px solid rgba(255,255,255,0.055)" }}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon size={11} style={{ color }} />
          <span className="font-mono text-[0.58rem] tracking-[2.5px] uppercase" style={{ color: "rgba(255,255,255,0.38)" }}>{label}</span>
        </div>
        <span className="font-mono text-[0.7rem] font-bold" style={{ color }}>{disp}</span>
      </div>
      <div style={{ height: "4px", background: "rgba(255,255,255,0.05)", borderRadius: "2px", overflow: "hidden" }}>
        <div
          style={{
            width: `${p}%`, height: "100%",
            background: `linear-gradient(90deg, ${color}cc, ${color})`,
            borderRadius: "2px",
            boxShadow: `0 0 8px ${color}55`,
            animation: "bar-fill 0.8s cubic-bezier(0.22,1,0.36,1) both",
          }}
        />
      </div>
    </div>
  );
}

// ── mutation chip ─────────────────────────────────────────────────────────────

const MUT_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  primary:   { bg: "rgba(212,82,10,0.12)",  border: "rgba(212,82,10,0.3)",  text: "#d4520a" },
  inherited: { bg: "rgba(90,170,48,0.10)",  border: "rgba(90,170,48,0.28)", text: "#5aaa30" },
  breeding:  { bg: "rgba(168,85,247,0.10)", border: "rgba(168,85,247,0.28)",text: "#a855f7" },
};

function MutChip({ label, type }: { label: string; type: keyof typeof MUT_COLORS }) {
  const c = MUT_COLORS[type];
  return (
    <span
      className="font-mono text-[0.56rem] tracking-[1.5px] uppercase px-2 py-0.5"
      style={{ background: c.bg, border: `1px solid ${c.border}`, color: c.text }}
    >
      {label}
    </span>
  );
}

// ── creature panel ─────────────────────────────────────────────────────────────

function CreaturePanel({ dino }: { dino: PlayerDino }) {
  const hasMuts =
    dino.mutations.primary.length   > 0 ||
    dino.mutations.inherited.length > 0 ||
    dino.mutations.breeding.length  > 0;

  const hpPct = pct(dino.health, dino.healthMax);

  const hpColor =
    hpPct > 60 ? "#4ade80" :
    hpPct > 30 ? "#fb923c" :
                 "#f43f5e";

  return (
    <div className="flex flex-col gap-3" style={{ animation: "panel-rise 0.4s ease both" }}>

      {/* Species header */}
      <div
        className="relative overflow-hidden px-5 py-4 flex items-center justify-between"
        style={{
          background: "linear-gradient(135deg, rgba(90,170,48,0.07) 0%, rgba(5,12,5,0.95) 60%)",
          border: "1px solid rgba(90,170,48,0.18)",
        }}
      >
        {/* Scan-line effect */}
        <div className="absolute left-0 right-0 h-[1px] pointer-events-none" style={{ background: "rgba(90,170,48,0.15)", animation: "scan-line 3s linear infinite" }} />

        <div>
          <p className="font-mono text-[0.52rem] tracking-[4px] uppercase mb-1" style={{ color: "rgba(90,170,48,0.55)" }}>
            Active Creature
          </p>
          <h2
            className="font-heading leading-none tracking-[3px] uppercase"
            style={{ fontSize: "clamp(1.5rem, 3vw, 2.2rem)", color: "#e8f0e2" }}
          >
            {dino.species}
          </h2>
        </div>

        {/* Prime badge */}
        {dino.isPrime ? (
          <div
            className="flex items-center gap-2 px-3 py-2"
            style={{
              background: "rgba(255,215,0,0.1)",
              border: "1px solid rgba(255,215,0,0.45)",
              animation: "prime-glow 2.5s ease-in-out infinite",
            }}
          >
            <Star size={12} style={{ color: "#ffd700", fill: "#ffd700" }} />
            <span className="font-mono text-[0.6rem] tracking-[3px] uppercase" style={{ color: "#ffd700" }}>Prime</span>
          </div>
        ) : dino.primeEligible ? (
          <div
            className="flex items-center gap-2 px-3 py-2"
            style={{ background: "rgba(255,215,0,0.05)", border: "1px solid rgba(255,215,0,0.2)" }}
          >
            <ShieldCheck size={12} style={{ color: "rgba(255,215,0,0.55)" }} />
            <span className="font-mono text-[0.6rem] tracking-[2px] uppercase" style={{ color: "rgba(255,215,0,0.55)" }}>Prime Eligible</span>
          </div>
        ) : null}
      </div>

      {/* Growth bar — prominent */}
      <div
        style={{
          padding: "16px 18px",
          background: "rgba(90,170,48,0.04)",
          border: "1px solid rgba(90,170,48,0.14)",
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <TrendingUp size={12} style={{ color: "#5aaa30" }} />
            <span className="font-mono text-[0.58rem] tracking-[3px] uppercase" style={{ color: "rgba(90,170,48,0.6)" }}>Growth</span>
          </div>
          <span className="font-heading text-[1.6rem] leading-none tracking-[1px]" style={{ color: "#5aaa30" }}>
            {dino.growth.toFixed(1)}<span className="text-[1rem] ml-0.5 opacity-60">%</span>
          </span>
        </div>
        <div style={{ height: "6px", background: "rgba(255,255,255,0.05)", borderRadius: "3px", overflow: "hidden" }}>
          <div
            style={{
              width: `${dino.growth}%`, height: "100%",
              background: "linear-gradient(90deg, #3d7a20, #5aaa30, #7acc44)",
              borderRadius: "3px",
              boxShadow: "0 0 12px rgba(90,170,48,0.5)",
              animation: "bar-fill 1s cubic-bezier(0.22,1,0.36,1) both",
            }}
          />
        </div>
      </div>

      {/* Vital stats */}
      <div className="grid grid-cols-1 gap-2">
        <StatBar label="Health"  value={dino.health}  max={dino.healthMax} color={hpColor}   icon={Heart}    unit="hp" />
        <StatBar label="Stamina" value={dino.stamina}  max={100}            color="#fb923c"   icon={Zap}      unit="%" />
        <StatBar label="Hunger"  value={dino.hunger}   max={100}            color="#fbbf24"   icon={TrendingUp} unit="%" />
        <StatBar label="Water"   value={dino.water}    max={100}            color="#38bdf8"   icon={Droplets} unit="%" />
      </div>

      {/* Mutations */}
      {hasMuts && (
        <div style={{ padding: "14px 16px", background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.05)" }}>
          <div className="flex items-center gap-2 mb-3">
            <Dna size={11} style={{ color: "rgba(255,255,255,0.3)" }} />
            <span className="font-mono text-[0.55rem] tracking-[3px] uppercase" style={{ color: "rgba(255,255,255,0.28)" }}>Mutations</span>
          </div>
          <div className="flex flex-col gap-2.5">
            {dino.mutations.primary.length > 0 && (
              <div>
                <p className="font-mono text-[0.5rem] tracking-[2px] uppercase mb-1.5" style={{ color: "#d4520a88" }}>Primary</p>
                <div className="flex flex-wrap gap-1.5">
                  {dino.mutations.primary.map(m => <MutChip key={m} label={m} type="primary" />)}
                </div>
              </div>
            )}
            {dino.mutations.inherited.length > 0 && (
              <div>
                <p className="font-mono text-[0.5rem] tracking-[2px] uppercase mb-1.5" style={{ color: "#5aaa3088" }}>Inherited</p>
                <div className="flex flex-wrap gap-1.5">
                  {dino.mutations.inherited.map(m => <MutChip key={m} label={m} type="inherited" />)}
                </div>
              </div>
            )}
            {dino.mutations.breeding.length > 0 && (
              <div>
                <p className="font-mono text-[0.5rem] tracking-[2px] uppercase mb-1.5" style={{ color: "#a855f788" }}>Breeding</p>
                <div className="flex flex-wrap gap-1.5">
                  {dino.mutations.breeding.map(m => <MutChip key={m} label={m} type="breeding" />)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── empty states ───────────────────────────────────────────────────────────────

function EmptyState({
  icon: Icon, title, body, action,
}: {
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
  title: string; body: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 py-16 text-center"
      style={{
        border: "1px solid rgba(255,255,255,0.05)",
        background: "rgba(3,8,3,0.7)",
        animation: "panel-rise 0.35s ease both",
      }}
    >
      <div
        className="w-14 h-14 flex items-center justify-center"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        <Icon size={22} style={{ color: "rgba(255,255,255,0.18)" }} />
      </div>
      <div>
        <p className="font-mono text-[0.7rem] tracking-[2px] uppercase mb-1.5" style={{ color: "rgba(255,255,255,0.35)" }}>{title}</p>
        <p className="font-mono text-[0.6rem] leading-relaxed" style={{ color: "rgba(255,255,255,0.2)", maxWidth: "260px" }}>{body}</p>
      </div>
      {action}
    </div>
  );
}

// ── main page ──────────────────────────────────────────────────────────────────

export default function LiveTrackerPage() {
  const { state, wsOnline, isConnecting } = useTrackerSocket();
  const { rconConnected, players, playerCount, maxPlayers, serverName, timestamp } = state;
  const { user } = useAuthStore();

  useEffect(() => { document.title = "Live Tracker | The Pit"; }, []);

  // Find the logged-in user's player entry by steam ID
  const myPlayer = user?.steam_id
    ? players.find(p => p.steamId === user.steam_id) ?? null
    : null;

  const hasSteam   = Boolean(user?.steam_id);
  const isOnline   = Boolean(myPlayer);
  const hasData    = Boolean(myPlayer?.dino);

  // Determine left-panel state
  type PanelState = "no-steam" | "offline" | "waiting" | "live";
  const panelState: PanelState =
    !hasSteam  ? "no-steam"  :
    !isOnline  ? "offline"   :
    !hasData   ? "waiting"   :
                 "live";

  return (
    <AppLayout>
      <style>{TRACKER_CSS}</style>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div
        className="relative mb-5 overflow-hidden flex items-center justify-between flex-wrap gap-4 px-7 py-5"
        style={{
          clipPath: "polygon(0 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%)",
          background: "linear-gradient(125deg, rgba(90,170,48,0.08) 0%, rgba(6,9,4,0.92) 60%)",
          border: "1px solid rgba(90,170,48,0.14)",
        }}
      >
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #5aaa30 0%, #7acc44 20%, rgba(90,170,48,0.12) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(90,170,48,0.38)",
        }} />
        <div>
          <p className="font-mono text-[0.58rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Real-time</p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.6rem,3vw,2.4rem)", color: "var(--text-1)" }}>
            Live Tracker
          </h1>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {isConnecting ? (
            <div className="flex items-center gap-2 font-mono text-[0.65rem] tracking-[2px] uppercase">
              <RefreshCw size={11} className="animate-spin" style={{ color: "#888" }} />
              <span style={{ color: "#888" }}>Connecting...</span>
            </div>
          ) : wsOnline ? (
            <div className="flex items-center gap-2 font-mono text-[0.65rem] tracking-[2px] uppercase">
              <div className="w-2 h-2 rounded-full" style={{ background: "#5aaa30", animation: "pulse-dot 2s ease-in-out infinite" }} />
              <span style={{ color: "#5aaa30" }}>Live</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 font-mono text-[0.65rem] tracking-[2px] uppercase">
              <RefreshCw size={11} className="animate-spin" style={{ color: "#888" }} />
              <span style={{ color: "#888" }}>Reconnecting...</span>
            </div>
          )}

          {!isConnecting && (
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 font-mono text-[0.6rem] tracking-[1.5px] uppercase"
              style={{
                background: rconConnected ? "rgba(90,170,48,0.08)" : "rgba(255,68,68,0.06)",
                border: `1px solid ${rconConnected ? "rgba(90,170,48,0.25)" : "rgba(255,68,68,0.2)"}`,
              }}
            >
              {rconConnected
                ? <><Wifi size={10} style={{ color: "#5aaa30" }} /><span style={{ color: "#5aaa30" }}>RCON</span></>
                : <><WifiOff size={10} style={{ color: "#ff4444" }} /><span style={{ color: "#ff4444" }}>RCON Offline</span></>}
            </div>
          )}
        </div>
      </div>

      {/* ── Two-column grid ─────────────────────────────────────────────────── */}
      <div className="grid lg:grid-cols-[1fr_320px] gap-4">

        {/* ── LEFT: My Creature ─────────────────────────────────────────────── */}
        <div className="order-2 lg:order-1">
          <p className="font-mono text-[0.52rem] tracking-[4px] uppercase mb-3" style={{ color: "rgba(90,170,48,0.45)" }}>
            My Creature
          </p>

          {panelState === "no-steam" && (
            <EmptyState
              icon={LinkIcon}
              title="Steam Account Not Linked"
              body="Link your Steam account in Settings to track your active creature in real time."
              action={
                <Link
                  to="/settings/accounts"
                  className="font-mono text-[0.62rem] tracking-[2px] uppercase px-4 py-2 transition-opacity hover:opacity-80"
                  style={{ background: "rgba(90,170,48,0.12)", border: "1px solid rgba(90,170,48,0.3)", color: "#5aaa30" }}
                >
                  Go to Settings
                </Link>
              }
            />
          )}

          {panelState === "offline" && (
            <EmptyState
              icon={AlertCircle}
              title="Not on The Pit"
              body="You're not currently online on the server. Join the game to see your creature stats here."
            />
          )}

          {panelState === "waiting" && (
            <EmptyState
              icon={RefreshCw}
              title="Waiting for Creature Data"
              body="You're online on the server. Creature stats will appear here once the data sync is ready."
            />
          )}

          {panelState === "live" && myPlayer?.dino && (
            <CreaturePanel dino={myPlayer.dino} />
          )}
        </div>

        {/* ── RIGHT: Server + Players ───────────────────────────────────────── */}
        <div className="flex flex-col gap-4 order-1 lg:order-2">

          {/* Server status */}
          <div style={{ background: "rgba(3,8,3,0.97)", border: "1px solid rgba(90,170,48,0.13)", padding: "18px" }}>
            <p className="font-mono text-[0.52rem] tracking-[4px] uppercase mb-4" style={{ color: "rgba(90,170,48,0.45)" }}>Server</p>

            <div className="flex items-center gap-3 mb-4">
              <div style={{
                width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                background: rconConnected ? "rgba(90,170,48,0.08)" : "rgba(255,68,68,0.06)",
                border: `1px solid ${rconConnected ? "rgba(90,170,48,0.25)" : "rgba(255,68,68,0.15)"}`,
              }}>
                {rconConnected
                  ? <Wifi size={16} style={{ color: "#5aaa30" }} />
                  : <WifiOff size={16} style={{ color: "#ff4444" }} />}
              </div>
              <div>
                <p className="font-mono text-[0.72rem] font-bold" style={{ color: rconConnected ? "#5aaa30" : "#ff4444" }}>
                  {rconConnected ? "Online" : "Offline"}
                </p>
                <p className="font-mono text-[0.58rem]" style={{ color: "rgba(255,255,255,0.3)" }}>{serverName}</p>
              </div>
            </div>

            <div style={{ padding: "10px 12px", background: "rgba(90,170,48,0.04)", border: "1px solid rgba(90,170,48,0.1)", marginBottom: "10px" }}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <Users size={11} style={{ color: "#5aaa30" }} />
                  <span className="font-mono text-[0.58rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.3)" }}>Online</span>
                </div>
                <span className="font-mono text-[0.8rem] font-bold" style={{ color: rconConnected ? "#5aaa30" : "rgba(255,255,255,0.15)" }}>
                  {rconConnected ? `${playerCount} / ${maxPlayers}` : "— / —"}
                </span>
              </div>
              {rconConnected && (
                <div style={{ height: "3px", background: "rgba(255,255,255,0.05)", borderRadius: "2px" }}>
                  <div style={{
                    width: `${Math.min((playerCount / maxPlayers) * 100, 100)}%`,
                    height: "100%", background: "#5aaa30", borderRadius: "2px",
                    boxShadow: "0 0 6px rgba(90,170,48,0.5)",
                  }} />
                </div>
              )}
            </div>

            <p className="font-mono text-[0.52rem]" style={{ color: "rgba(255,255,255,0.15)" }}>
              Updated {timestamp ? timeSince(timestamp) : "—"}
            </p>
          </div>

          {/* Players list */}
          <div style={{ background: "rgba(3,8,3,0.97)", border: "1px solid rgba(90,170,48,0.13)", padding: "18px", flex: 1 }}>
            <p className="font-mono text-[0.52rem] tracking-[4px] uppercase mb-4" style={{ color: "rgba(90,170,48,0.45)" }}>Players Online</p>

            {isConnecting ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw size={14} className="animate-spin" style={{ color: "rgba(255,255,255,0.1)" }} />
              </div>
            ) : !rconConnected ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2">
                <WifiOff size={16} style={{ color: "rgba(255,68,68,0.2)" }} />
                <span className="font-mono text-[0.58rem] tracking-[2px] uppercase" style={{ color: "rgba(255,68,68,0.25)" }}>RCON Offline</span>
              </div>
            ) : players.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <span className="font-mono text-[0.58rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.15)" }}>No players online</span>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5 overflow-y-auto max-h-72" style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(90,170,48,0.15) transparent" }}>
                {players.map((p, i) => {
                  const isMe = p.steamId === user?.steam_id;
                  return (
                    <div
                      key={p.steamId || i}
                      className="flex items-center gap-2.5 px-2 py-1.5"
                      style={{
                        borderBottom: "1px solid rgba(255,255,255,0.03)",
                        background: isMe ? "rgba(90,170,48,0.06)" : "transparent",
                      }}
                    >
                      <div style={{
                        width: "5px", height: "5px", borderRadius: "50%", flexShrink: 0,
                        background: isMe ? "#5aaa30" : "rgba(255,255,255,0.18)",
                        boxShadow: isMe ? "0 0 5px #5aaa3099" : "none",
                      }} />
                      <span
                        className="font-mono text-[0.62rem] truncate"
                        style={{ color: isMe ? "#5aaa30" : "rgba(255,255,255,0.45)" }}
                      >
                        {p.name}
                        {isMe && <span className="ml-1.5 opacity-50">◀ you</span>}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
