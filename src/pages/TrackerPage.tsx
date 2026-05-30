import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import {
  Wifi, WifiOff, Users, MapPin, RefreshCw, Search,
  ChevronDown, ChevronRight, RotateCcw, Menu, X,
} from "lucide-react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useTrackerSocket } from "@/hooks/useTrackerSocket";

// ── Image dimensions (1920×1923 — square) ───────────────────────────────────
const IMG_W = 1920;
const IMG_H = 1923;

// ── Named locations ──────────────────────────────────────────────────────────
const LOCATIONS = [
  { name: "NE Cape",          x: 83, y: 7  },
  { name: "North Bay",        x: 54, y: 12 },
  { name: "Northern Jungle",  x: 62, y: 21 },
  { name: "North Plains",     x: 74, y: 19 },
  { name: "Port",             x: 90, y: 25 },
  { name: "NW Ridge",         x: 41, y: 27 },
  { name: "Water Access",     x: 60, y: 30 },
  { name: "Forks Plains",     x: 68, y: 38 },
  { name: "Eastern Lake",     x: 79, y: 34 },
  { name: "East Coast",       x: 89, y: 43 },
  { name: "Highland",         x: 46, y: 43 },
  { name: "Jungle I Sector",  x: 61, y: 43 },
  { name: "West Coast",       x: 27, y: 49 },
  { name: "West Rail",        x: 37, y: 50 },
  { name: "Delta",            x: 62, y: 51 },
  { name: "Tide Pool",        x: 82, y: 51 },
  { name: "Mudflats",         x: 30, y: 58 },
  { name: "South Plains",     x: 55, y: 60 },
  { name: "Sandbank Bay",     x: 74, y: 57 },
  { name: "The Pit",          x: 27, y: 73, highlight: true },
  { name: "Swamps",           x: 56, y: 69 },
  { name: "Delta Bay",        x: 72, y: 66 },
  { name: "Southern Beach W", x: 46, y: 83 },
  { name: "Southern Beach E", x: 62, y: 83 },
] as const;

type Location = (typeof LOCATIONS)[number] & { highlight?: boolean };

// ── Helpers ──────────────────────────────────────────────────────────────────
function timeSince(ts: number) {
  if (!ts) return "—";
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  return `${Math.floor(s / 60)}m ago`;
}

function pctToCoords(px: number, py: number) {
  return { x: Math.round((px / 100) * 4000 - 2000), y: Math.round((py / 100) * 4000 - 2000) };
}

function Toggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} style={{
      position: "relative", width: "36px", height: "20px", borderRadius: "10px", flexShrink: 0, cursor: "pointer",
      background: enabled ? "rgba(90,170,48,0.85)" : "rgba(255,255,255,0.08)",
      border: `1px solid ${enabled ? "rgba(90,170,48,0.6)" : "rgba(255,255,255,0.12)"}`,
      transition: "background 0.2s, border-color 0.2s",
    }}>
      <div style={{
        position: "absolute", top: "2px", width: "14px", height: "14px", borderRadius: "50%",
        left: enabled ? "calc(100% - 16px)" : "2px",
        background: enabled ? "#fff" : "rgba(255,255,255,0.35)",
        boxShadow: enabled ? "0 0 8px rgba(90,170,48,0.7)" : "none",
        transition: "left 0.2s, background 0.2s, box-shadow 0.2s",
      }} />
    </button>
  );
}

// ── Map label chip (outside transform so size stays constant) ────────────────
function MapLabel({ sx, sy, name, color, highlight }: {
  sx: number; sy: number; name: string; color: string; highlight?: boolean;
}) {
  return (
    <div style={{
      position: "absolute",
      left: `${sx}px`,
      top: `${sy}px`,
      transform: "translate(-50%, -100%)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      pointerEvents: "none",
      zIndex: 15,
    }}>
      <div style={{
        background: "rgba(3,8,3,0.88)",
        border: `1px solid ${color}60`,
        padding: "2px 8px 2px 5px",
        display: "flex",
        alignItems: "center",
        gap: "5px",
        whiteSpace: "nowrap",
        backdropFilter: "blur(8px)",
        boxShadow: highlight ? `0 0 14px ${color}28, 0 2px 8px rgba(0,0,0,0.6)` : `0 2px 8px rgba(0,0,0,0.6)`,
      }}>
        <div style={{
          width: "4px", height: "4px", borderRadius: "50%", flexShrink: 0,
          background: color,
          boxShadow: `0 0 5px ${color}aa`,
        }} />
        <span style={{
          fontFamily: "monospace", fontSize: "9px", letterSpacing: "0.9px",
          color, textTransform: "uppercase",
          fontWeight: highlight ? "700" : "500",
        }}>
          {name}
        </span>
      </div>
      <div style={{
        width: "6px", height: "6px", borderRadius: "50%",
        background: color,
        boxShadow: `0 0 8px ${color}99`,
        marginTop: "2px",
      }} />
    </div>
  );
}

// ── Component ────────────────────────────────────────────────────────────────
export default function TrackerPage() {
  const { state, wsOnline, isConnecting } = useTrackerSocket();
  const [, setTick] = useState(0);

  // Sidebar
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [showLabels, setShowLabels] = useState(true);
  const [showPlayerBadge, setShowPlayerBadge] = useState(true);
  const [locationsOpen, setLocationsOpen] = useState(true);
  const [playersOpen, setPlayersOpen] = useState(true);

  // Map transform
  const transformRef = useRef({ x: 0, y: 0, scale: 1 });
  const [transform, setTransformState] = useState({ x: 0, y: 0, scale: 1 });
  const [dragging, setDragging] = useState(false);
  const [waypoint, setWaypoint] = useState<{ x: number; y: number } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const isDrag = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });
  const lastTouchDist = useRef<number | null>(null);
  const lastTouchMid = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => { document.title = "Live Tracker | The Pit"; }, []);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 10000);
    return () => clearInterval(id);
  }, []);

  const { rconConnected, players, playerCount, maxPlayers, serverName, timestamp } = state;

  const setTransform = useCallback((updater: (prev: typeof transformRef.current) => typeof transformRef.current) => {
    const next = updater(transformRef.current);
    transformRef.current = next;
    setTransformState(next);
  }, []);

  const computeFit = useCallback(() => {
    const el = containerRef.current;
    if (!el) return null;
    const { width, height } = el.getBoundingClientRect();
    if (!width || !height) return null;
    const s = Math.min(width / IMG_W, height / IMG_H);
    return { scale: s, x: (width - IMG_W * s) / 2, y: (height - IMG_H * s) / 2 };
  }, []);

  useLayoutEffect(() => {
    const t = computeFit();
    if (!t) return;
    transformRef.current = t;
    setTransformState(t);
  }, [computeFit]);

  const zoomAt = useCallback((clientX: number, clientY: number, factor: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    setTransform(prev => {
      const s = Math.max(0.1, Math.min(12, prev.scale * factor));
      const r = s / prev.scale;
      return { scale: s, x: mx - (mx - prev.x) * r, y: my - (my - prev.y) * r };
    });
  }, [setTransform]);

  const flyTo = useCallback((locX: number, locY: number) => {
    const el = containerRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const scale = 3.5;
    const next = { scale, x: width / 2 - (locX / 100) * IMG_W * scale, y: height / 2 - (locY / 100) * IMG_H * scale };
    transformRef.current = next;
    setTransformState(next);
    setSidebarOpen(false);
  }, []);

  const resetView = useCallback(() => {
    const t = computeFit();
    if (!t) return;
    transformRef.current = t;
    setTransformState(t);
  }, [computeFit]);

  // ── Mouse events ─────────────────────────────────────────────────────────
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    isDrag.current = true;
    setDragging(true);
    lastPos.current = { x: e.clientX, y: e.clientY };
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDrag.current) {
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      lastPos.current = { x: e.clientX, y: e.clientY };
      setTransform(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
    }
    const el = containerRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const t = transformRef.current;
      setWaypoint(pctToCoords(
        ((e.clientX - rect.left) - t.x) / t.scale / IMG_W * 100,
        ((e.clientY - rect.top)  - t.y) / t.scale / IMG_H * 100,
      ));
    }
  }, [setTransform]);

  const onMouseUp = useCallback(() => { isDrag.current = false; setDragging(false); }, []);

  // ── Touch events (pan + pinch zoom) ──────────────────────────────────────
  const onTouchStart = useCallback((e: TouchEvent) => {
    if (e.touches.length === 1) {
      isDrag.current = true;
      setDragging(true);
      lastPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      lastTouchDist.current = null;
      lastTouchMid.current = null;
    } else if (e.touches.length === 2) {
      isDrag.current = false;
      setDragging(false);
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      lastTouchDist.current = Math.hypot(dx, dy);
      lastTouchMid.current = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
      };
    }
  }, []);

  const onTouchMove = useCallback((e: TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 1 && isDrag.current) {
      const dx = e.touches[0].clientX - lastPos.current.x;
      const dy = e.touches[0].clientY - lastPos.current.y;
      lastPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      setTransform(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
    } else if (e.touches.length === 2) {
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const dist = Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY);
      const mid = { x: (t0.clientX + t1.clientX) / 2, y: (t0.clientY + t1.clientY) / 2 };
      if (lastTouchDist.current !== null && lastTouchMid.current !== null) {
        const factor = dist / lastTouchDist.current;
        const panDx = mid.x - lastTouchMid.current.x;
        const panDy = mid.y - lastTouchMid.current.y;
        const el = containerRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          const mx = mid.x - rect.left;
          const my = mid.y - rect.top;
          setTransform(prev => {
            const s = Math.max(0.1, Math.min(12, prev.scale * factor));
            const r = s / prev.scale;
            return {
              scale: s,
              x: mx - (mx - prev.x) * r + panDx,
              y: my - (my - prev.y) * r + panDy,
            };
          });
        }
      }
      lastTouchDist.current = dist;
      lastTouchMid.current = mid;
    }
  }, [setTransform]);

  const onTouchEnd = useCallback((e: TouchEvent) => {
    if (e.touches.length === 0) {
      isDrag.current = false;
      setDragging(false);
      lastTouchDist.current = null;
      lastTouchMid.current = null;
    } else if (e.touches.length === 1) {
      isDrag.current = true;
      lastPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      lastTouchDist.current = null;
      lastTouchMid.current = null;
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const wheelHandler = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.18 : 1 / 1.18);
    };
    el.addEventListener("wheel", wheelHandler, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener("wheel", wheelHandler);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [zoomAt, onTouchStart, onTouchMove, onTouchEnd]);

  const filteredLocations = search
    ? (LOCATIONS as unknown as Location[]).filter(l => l.name.toLowerCase().includes(search.toLowerCase()))
    : (LOCATIONS as unknown as Location[]);

  const toScreen = (px: number, py: number) => ({
    sx: (px / 100) * IMG_W * transform.scale + transform.x,
    sy: (py / 100) * IMG_H * transform.scale + transform.y,
  });

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <AppLayout>
      {/* Header */}
      <div className="relative mb-3 lg:mb-5 overflow-hidden flex items-center justify-between flex-wrap gap-2 px-4 lg:px-7 py-3 lg:py-5" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(90,170,48,0.08) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(90,170,48,0.14)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #5aaa30 0%, #7acc44 20%, rgba(90,170,48,0.12) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(90,170,48,0.38)",
        }} />
        <div>
          <p className="font-mono text-[0.58rem] lg:text-[0.62rem] tracking-[4px] lg:tracking-[5px] uppercase mb-0.5 lg:mb-1" style={{ color: "#5aaa30" }}>// Real-time</p>
          <h1 className="font-heading leading-none tracking-[2px] lg:tracking-[3px] uppercase" style={{ fontSize: "clamp(1.3rem, 4vw, 2.4rem)", color: "var(--text-1)" }}>Live Tracker</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 font-mono text-[0.65rem] lg:text-[0.7rem] tracking-[2px] uppercase">
            {isConnecting ? (
              <><RefreshCw size={11} className="animate-spin" style={{ color: "#888" }} /><span style={{ color: "#888" }}>Connecting...</span></>
            ) : wsOnline ? (
              <><div className="w-2 h-2 rounded-full bg-isle-green" style={{ animation: "pulse-dot 2s ease-in-out infinite" }} /><span className="text-isle-green">Live</span></>
            ) : (
              <><RefreshCw size={11} className="animate-spin" style={{ color: "#888" }} /><span style={{ color: "#888" }}>Reconnecting...</span></>
            )}
          </div>
          {!isConnecting && (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[0.62rem] tracking-[1.5px] uppercase" style={{
              background: rconConnected ? "rgba(90,170,48,0.08)" : "rgba(255,68,68,0.06)",
              border: `1px solid ${rconConnected ? "rgba(90,170,48,0.25)" : "rgba(255,68,68,0.2)"}`,
            }}>
              {rconConnected
                ? <><Wifi size={10} className="text-isle-green" /> RCON</>
                : <><WifiOff size={10} style={{ color: "#ff4444" }} /> <span style={{ color: "#ff4444" }}>Offline</span></>}
            </div>
          )}
        </div>
      </div>

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(2px)" }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main layout */}
      <div className="flex gap-3 min-h-[300px] h-[calc(100dvh-300px)] lg:h-[calc(100vh-230px)]">

        {/* ── SIDEBAR ── */}
        <div
          className={[
            "fixed inset-y-0 left-0 w-[280px] z-50",
            "lg:relative lg:inset-auto lg:w-[260px] lg:z-auto lg:flex-shrink-0",
            "flex flex-col overflow-hidden",
            "transition-transform duration-[240ms] ease-[cubic-bezier(0.4,0,0.2,1)]",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
            "lg:translate-x-0",
          ].join(" ")}
          style={{
            background: "rgba(3,8,3,0.97)",
            border: "1px solid rgba(90,170,48,0.15)",
            clipPath: "polygon(0 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%)",
          }}
        >
          {/* Mobile sidebar header */}
          <div className="flex items-center justify-between px-3 py-2.5 lg:hidden" style={{ borderBottom: "1px solid rgba(90,170,48,0.1)", background: "rgba(90,170,48,0.04)" }}>
            <span className="font-mono text-[0.62rem] tracking-[4px] uppercase" style={{ color: "rgba(90,170,48,0.65)" }}>Map Data</span>
            <button
              onClick={() => setSidebarOpen(false)}
              style={{ padding: "6px", color: "rgba(255,255,255,0.35)", cursor: "pointer", lineHeight: 0 }}
            >
              <X size={15} />
            </button>
          </div>

          {/* Search */}
          <div className="p-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
            <div className="flex items-center gap-2 px-3 py-2" style={{
              background: "rgba(255,255,255,0.025)",
              border: "1px solid rgba(255,255,255,0.07)",
            }}>
              <Search size={11} style={{ color: "rgba(90,170,48,0.55)", flexShrink: 0 }} />
              <input
                type="text"
                placeholder="Search locations..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="bg-transparent flex-1 outline-none font-mono text-[0.68rem] text-isle-text1 placeholder-isle-text3"
                style={{ caretColor: "#5aaa30" }}
              />
            </div>
          </div>

          {/* Overlays */}
          <div className="px-3 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
            <p className="font-mono text-[0.52rem] tracking-[4px] uppercase mb-2.5" style={{ color: "rgba(90,170,48,0.5)" }}>Overlays</p>
            <div className="flex flex-col gap-3">
              {([
                { label: "Location Labels", desc: "Named map markers", val: showLabels,      set: () => setShowLabels(v => !v)      },
                { label: "Player Counter",  desc: "Live online badge",  val: showPlayerBadge, set: () => setShowPlayerBadge(v => !v) },
              ] as const).map(({ label, desc, val, set }) => (
                <div key={label} className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[0.68rem] text-isle-text1">{label}</p>
                    <p className="font-mono text-[0.56rem] text-isle-text3 opacity-45">{desc}</p>
                  </div>
                  <Toggle enabled={val} onToggle={set} />
                </div>
              ))}
            </div>
          </div>

          {/* Scrollable list */}
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(90,170,48,0.18) transparent" }}>

            {/* Named locations */}
            <div>
              <button
                onClick={() => setLocationsOpen(v => !v)}
                className="w-full flex items-center justify-between px-3 py-2.5 transition-colors hover:bg-white/[0.02]"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", minHeight: "44px" }}
              >
                <div className="flex items-center gap-2">
                  <MapPin size={12} style={{ color: "#5aaa30" }} />
                  <span className="font-mono text-[0.7rem] text-isle-text2">Locations</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[0.65rem] font-bold" style={{ color: "#5aaa30" }}>{filteredLocations.length}</span>
                  {locationsOpen ? <ChevronDown size={11} style={{ color: "rgba(255,255,255,0.28)" }} /> : <ChevronRight size={11} style={{ color: "rgba(255,255,255,0.28)" }} />}
                </div>
              </button>
              {locationsOpen && filteredLocations.map(loc => (
                <button
                  key={loc.name}
                  onClick={() => flyTo(loc.x, loc.y)}
                  className="w-full flex items-center justify-between pl-7 pr-3 group transition-colors hover:bg-white/[0.03] active:bg-white/[0.05]"
                  style={{ borderBottom: "1px solid rgba(255,255,255,0.025)", minHeight: "40px", paddingTop: "7px", paddingBottom: "7px" }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div style={{
                      width: "5px", height: "5px", borderRadius: "50%", flexShrink: 0,
                      background: (loc as Location).highlight ? "#5aaa30" : "rgba(90,170,48,0.45)",
                      boxShadow: (loc as Location).highlight ? "0 0 5px #5aaa30" : "none",
                    }} />
                    <span className="font-mono text-[0.64rem] text-isle-text3 group-hover:text-isle-text1 transition-colors truncate text-left">{loc.name}</span>
                  </div>
                  <ChevronRight size={9} style={{ color: "rgba(90,170,48,0)", flexShrink: 0, transition: "color 0.15s" }} className="group-hover:!text-isle-green" />
                </button>
              ))}
            </div>

            {/* Players online */}
            <div>
              <button
                onClick={() => setPlayersOpen(v => !v)}
                className="w-full flex items-center justify-between px-3 py-2.5 transition-colors hover:bg-white/[0.02]"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", minHeight: "44px" }}
              >
                <div className="flex items-center gap-2">
                  <Users size={12} style={{ color: "#5aaa30" }} />
                  <span className="font-mono text-[0.7rem] text-isle-text2">Players Online</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[0.65rem] font-bold" style={{ color: rconConnected ? "#5aaa30" : "rgba(255,255,255,0.2)" }}>
                    {rconConnected ? playerCount : "—"}
                  </span>
                  {playersOpen ? <ChevronDown size={11} style={{ color: "rgba(255,255,255,0.28)" }} /> : <ChevronRight size={11} style={{ color: "rgba(255,255,255,0.28)" }} />}
                </div>
              </button>
              {playersOpen && (
                <>
                  {isConnecting ? (
                    <div className="flex items-center justify-center py-5"><RefreshCw size={13} className="animate-spin" style={{ color: "rgba(255,255,255,0.15)" }} /></div>
                  ) : !rconConnected ? (
                    <div className="flex items-center justify-center py-5 gap-2">
                      <WifiOff size={12} style={{ color: "rgba(255,68,68,0.3)" }} />
                      <span className="font-mono text-[0.6rem] tracking-[2px] uppercase" style={{ color: "rgba(255,68,68,0.35)" }}>Offline</span>
                    </div>
                  ) : players.length === 0 ? (
                    <div className="flex items-center justify-center py-5">
                      <span className="font-mono text-[0.6rem] text-isle-text3 opacity-30 tracking-[2px] uppercase">No players</span>
                    </div>
                  ) : players.slice(0, 40).map((p, i) => (
                    <div key={p.steamId || i} className="flex items-center gap-2 pl-7 pr-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.025)", minHeight: "36px" }}>
                      <div style={{ width: "4px", height: "4px", borderRadius: "50%", background: "#5aaa30", boxShadow: "0 0 4px #5aaa30", flexShrink: 0 }} />
                      <span className="font-mono text-[0.62rem] text-isle-text3 truncate">{p.name}</span>
                    </div>
                  ))}
                  {players.length > 40 && (
                    <div className="pl-7 pr-3 py-2">
                      <span className="font-mono text-[0.58rem] text-isle-text3 opacity-35">+{players.length - 40} more</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="px-3 pt-2.5 pb-2" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
            <p className="font-mono text-[0.52rem] tracking-[4px] uppercase mb-2" style={{ color: "rgba(90,170,48,0.5)" }}>Actions</p>
            <div className="flex gap-2">
              <button onClick={resetView} className="flex-1 flex items-center justify-center gap-1.5 py-2 font-mono text-[0.6rem] tracking-[1px] uppercase transition-all hover:border-isle-green hover:text-isle-text1 active:opacity-70"
                style={{ border: "1px solid rgba(255,255,255,0.09)", color: "rgba(200,230,200,0.4)", cursor: "pointer", background: "transparent", minHeight: "36px" }}>
                <RotateCcw size={9} /> Reset
              </button>
              <Link to="/friends" className="flex-1 flex items-center justify-center gap-1.5 py-2 font-mono text-[0.6rem] tracking-[1px] uppercase transition-opacity hover:opacity-90"
                style={{ border: "1px solid rgba(90,170,48,0.28)", background: "rgba(90,170,48,0.07)", color: "#5aaa30", minHeight: "36px" }}>
                → Friends
              </Link>
            </div>
          </div>

          {/* Waypoint */}
          <div className="px-3 py-2.5" style={{ borderTop: "1px solid rgba(255,255,255,0.05)", background: "rgba(90,170,48,0.025)" }}>
            <p className="font-mono text-[0.52rem] tracking-[4px] uppercase mb-1.5" style={{ color: "rgba(90,170,48,0.45)" }}>Waypoint</p>
            {waypoint ? (
              <div className="flex gap-5">
                <span className="font-mono text-[0.72rem]" style={{ color: "rgba(200,230,200,0.7)" }}>X <span style={{ color: "#5aaa30" }}>{waypoint.x}</span></span>
                <span className="font-mono text-[0.72rem]" style={{ color: "rgba(200,230,200,0.7)" }}>Y <span style={{ color: "#5aaa30" }}>{waypoint.y}</span></span>
              </div>
            ) : (
              <span className="font-mono text-[0.58rem] text-isle-text3 opacity-25">Hover map to see coords</span>
            )}
          </div>
        </div>

        {/* ── MAP ── */}
        <div
          ref={containerRef}
          className="flex-1 relative overflow-hidden select-none"
          style={{ background: "#040b04", border: "1px solid rgba(90,170,48,0.14)", cursor: dragging ? "grabbing" : "crosshair", touchAction: "none" }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={() => { onMouseUp(); setWaypoint(null); }}
        >
          {/* Mobile sidebar toggle button */}
          <button
            className="lg:hidden"
            onClick={() => setSidebarOpen(v => !v)}
            style={{
              position: "absolute", top: "12px", left: "12px", zIndex: 35,
              width: "40px", height: "40px",
              background: "rgba(3,8,3,0.88)",
              border: "1px solid rgba(90,170,48,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", backdropFilter: "blur(8px)",
            }}
          >
            <Menu size={16} style={{ color: "#5aaa30" }} />
          </button>

          {/* Transformable canvas */}
          <div style={{
            position: "absolute", top: 0, left: 0,
            width: `${IMG_W}px`, height: `${IMG_H}px`,
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            transformOrigin: "0 0",
            willChange: "transform",
            transition: dragging ? "none" : "transform 0.06s ease-out",
          }}>
            <img src="/map.png" alt="Evrima Map" draggable={false} style={{
              width: "100%", height: "100%", display: "block", opacity: 0.87, userSelect: "none", pointerEvents: "none",
            }} />
            <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
          </div>

          {/* HTML label overlay — constant screen size */}
          <div style={{ position: "absolute", inset: 0, zIndex: 15, pointerEvents: "none", overflow: "hidden" }}>
            {showLabels && (LOCATIONS as unknown as Location[]).map(loc => {
              const { sx, sy } = toScreen(loc.x, loc.y);
              return (
                <MapLabel
                  key={loc.name}
                  sx={sx} sy={sy}
                  name={loc.name}
                  color={loc.highlight ? "#5aaa30" : "rgba(170,220,170,0.88)"}
                  highlight={!!loc.highlight}
                />
              );
            })}
          </div>

          {/* Zoom controls */}
          <div style={{ position: "absolute", bottom: "40px", right: "14px", display: "flex", flexDirection: "column", gap: "2px", zIndex: 30 }}>
            {[{ label: "+", delta: 1.4 }, { label: "−", delta: 1 / 1.4 }].map(({ label, delta }) => (
              <button key={label} onClick={() => { const el = containerRef.current; if (el) zoomAt(el.offsetWidth / 2, el.offsetHeight / 2, delta); }}
                style={{ width: "36px", height: "36px", background: "rgba(4,11,4,0.88)", border: "1px solid rgba(90,170,48,0.22)", color: "#5aaa30", fontFamily: "monospace", fontSize: "1.1rem", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(6px)", transition: "border-color 0.15s" }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(90,170,48,0.55)")}
                onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(90,170,48,0.22)")}>
                {label}
              </button>
            ))}
            <button onClick={resetView} style={{ width: "36px", height: "36px", background: "rgba(4,11,4,0.88)", border: "1px solid rgba(90,170,48,0.22)", color: "rgba(90,170,48,0.7)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(6px)", transition: "border-color 0.15s", marginTop: "4px" }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(90,170,48,0.55)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(90,170,48,0.22)")}>
              <RotateCcw size={12} />
            </button>
          </div>

          {/* Scale indicator */}
          <div style={{ position: "absolute", bottom: "40px", left: "14px", zIndex: 30 }}>
            <span className="font-mono text-[0.55rem] tracking-[2px] uppercase" style={{ color: "rgba(90,170,48,0.4)" }}>{transform.scale.toFixed(1)}x</span>
          </div>

          {/* Player count badge */}
          {showPlayerBadge && rconConnected && (
            <div style={{ position: "absolute", top: "12px", right: "12px", display: "flex", alignItems: "center", gap: "8px", padding: "6px 12px", background: "rgba(3,8,3,0.82)", border: "1px solid rgba(90,170,48,0.3)", backdropFilter: "blur(10px)", zIndex: 30 }}>
              <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#5aaa30", boxShadow: "0 0 7px #5aaa30", animation: "pulse-dot 1.6s ease-in-out infinite", flexShrink: 0 }} />
              <span className="font-mono text-[0.7rem] tracking-[2px] uppercase font-bold" style={{ color: "#5aaa30" }}>{playerCount} / {maxPlayers}</span>
              <span className="font-mono text-[0.6rem] text-isle-text3 opacity-55 hidden sm:inline">online</span>
            </div>
          )}

          {/* RCON offline overlay */}
          {!isConnecting && !rconConnected && (
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px", background: "rgba(0,0,0,0.5)", zIndex: 20, pointerEvents: "none" }}>
              <WifiOff size={26} style={{ color: "rgba(255,68,68,0.32)" }} />
              <p className="font-mono text-[0.68rem] tracking-[3px] uppercase" style={{ color: "rgba(255,68,68,0.4)" }}>RCON Offline</p>
            </div>
          )}

          {/* Status bar */}
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "28px", padding: "0 12px", background: "rgba(0,0,0,0.65)", borderTop: "1px solid rgba(255,255,255,0.04)", display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 30, backdropFilter: "blur(4px)" }}>
            <span className="font-mono text-[0.57rem] tracking-[1px] uppercase text-isle-text3 opacity-38">{serverName}</span>
            <span className="font-mono text-[0.57rem] text-isle-text3 opacity-28">{timestamp ? `Updated ${timeSince(timestamp)}` : "—"}</span>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
