import { useState, useEffect, useRef } from "react";
import { Zap, Clock, CheckCircle, AlertTriangle, ChevronRight, RefreshCw, Shield } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";
import { FragmentIcon } from "@/components/svg/DinoSVGs";

interface Destination { id: string; name: string; desc: string; danger: "low" | "medium" | "high" }
interface TeleportStatus {
  cost: number; balance: number; canAfford: boolean; tier: string;
  steamId: string | null; onCooldown: boolean; cooldownEndsAt: string | null;
  lastDestination: string | null; destinations: Destination[];
}

const TIER_LABEL: Record<string, string> = {
  none: "Standard", lone_survivor: "Lone Survivor",
  pack_hunter: "Pack Hunter", alpha: "Alpha", one_above_all: "One Above All",
};
const DANGER_COLOR = { low: "#5aaa30", medium: "#facc15", high: "#f43f5e" };
const DANGER_LABEL = { low: "Safe",    medium: "Moderate", high: "Dangerous" };

function Countdown({ endsAt }: { endsAt: string }) {
  const [remaining, setRemaining] = useState("");

  useEffect(() => {
    function tick() {
      const diff = new Date(endsAt).getTime() - Date.now();
      if (diff <= 0) { setRemaining("Ready"); return; }
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(`${m}m ${s.toString().padStart(2, "0")}s`);
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  return <span>{remaining}</span>;
}

export default function TeleportPage() {
  const { user, updateProfile } = useAuthStore();
  const [status, setStatus]       = useState<TeleportStatus | null>(null);
  const [loading, setLoading]     = useState(true);
  const [selected, setSelected]   = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    document.title = "Teleport | The Pit";
    loadStatus();
  }, []);

  async function loadStatus() {
    setLoading(true);
    try {
      const data = await api.get<TeleportStatus>("/teleport/status");
      setStatus(data);
    } catch { toast.error("Failed to load teleport status"); }
    finally { setLoading(false); }
  }

  async function requestTeleport() {
    if (!selected || !confirmed || requesting) return;
    setRequesting(true);
    try {
      const data = await api.post<{ ok: boolean; newBalance: number; cooldownEndsAt: string; destination: string }>(
        "/teleport/request", { destinationId: selected }
      );
      updateProfile({ fragments: data.newBalance });
      toast.success(`Teleport to ${data.destination} requested! An admin will execute it in-game.`);
      setSelected(null);
      setConfirmed(false);
      await loadStatus();
    } catch (e: any) {
      if (e.message === "on_cooldown") toast.error("Teleport is on cooldown.");
      else if (e.message === "insufficient_fragments") toast.error("Insufficient Fossils.");
      else toast.error(e.message ?? "Teleport failed");
    } finally {
      setRequesting(false);
    }
  }

  const selectedDest = status?.destinations.find(d => d.id === selected);

  return (
    <AppLayout>
      {/* Header */}
      <div className="relative mb-6 overflow-hidden flex items-center justify-between flex-wrap gap-4 px-7 py-5" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(90,170,48,0.08) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(90,170,48,0.14)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #5aaa30 0%, #7acc44 20%, rgba(90,170,48,0.1) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(90,170,48,0.38)",
        }} />
        <div>
          <p className="font-mono text-[0.62rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Fast Travel</p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.6rem,3vw,2.4rem)", color: "var(--text-1)" }}>
            Teleport
          </h1>
        </div>
        {user && (
          <div className="flex items-center gap-2 px-4 py-2 font-mono text-[0.72rem]" style={{ background: "rgba(90,170,48,0.07)", border: "1px solid rgba(90,170,48,0.2)" }}>
            <FragmentIcon size={13} color="#5aaa30" />
            <span style={{ color: "#7ccc44", fontWeight: 700 }}>{user.fragments.toLocaleString()}</span>
            <span style={{ color: "rgba(90,170,48,0.4)", letterSpacing: "2px", fontSize: "0.58rem" }}>FOSSILS</span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <RefreshCw size={18} className="animate-spin" style={{ color: "rgba(255,255,255,0.2)" }} />
        </div>
      ) : !status ? (
        <div className="py-20 text-center">
          <p className="font-mono text-[0.7rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>Failed to load</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_320px] gap-4 items-start">

          {/* Left — destination grid */}
          <div className="flex flex-col gap-4">
            {/* Cost banner */}
            <div className="flex items-center justify-between px-5 py-3 flex-wrap gap-3" style={{
              background: "rgba(3,5,2,0.98)",
              border: "1px solid rgba(255,255,255,0.07)",
            }}>
              <div className="flex items-center gap-3">
                <Zap size={14} style={{ color: "#5aaa30" }} />
                <div>
                  <p className="font-mono text-[0.58rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.25)" }}>
                    Your tier: {TIER_LABEL[status.tier]}
                  </p>
                  <p className="font-mono text-[0.82rem] font-bold" style={{ color: status.canAfford ? "#5aaa30" : "#f43f5e" }}>
                    {status.cost === 0 ? "FREE" : `${status.cost.toLocaleString()} Fossils`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 font-mono text-[0.6rem]">
                <div className="flex items-center gap-1.5" style={{ color: "rgba(255,255,255,0.3)" }}>
                  <Clock size={11} /> 1h cooldown
                </div>
                <div className="flex items-center gap-1.5" style={{ color: "rgba(255,255,255,0.3)" }}>
                  <Shield size={11} /> Requires 80% HP + Stamina
                </div>
              </div>
            </div>

            {/* Cooldown warning */}
            {status.onCooldown && status.cooldownEndsAt && (
              <div className="flex items-center gap-3 px-5 py-3" style={{
                background: "rgba(250,204,21,0.05)",
                border: "1px solid rgba(250,204,21,0.2)",
              }}>
                <Clock size={14} style={{ color: "#facc15", flexShrink: 0 }} />
                <div>
                  <p className="font-mono text-[0.68rem] font-bold" style={{ color: "#facc15" }}>
                    Cooldown active — <Countdown endsAt={status.cooldownEndsAt} />
                  </p>
                  {status.lastDestination && (
                    <p className="font-mono text-[0.58rem] mt-0.5" style={{ color: "rgba(255,255,255,0.25)" }}>
                      Last teleport: {status.lastDestination}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Destinations */}
            <div className="grid sm:grid-cols-2 gap-3">
              {status.destinations.map(dest => {
                const isSelected = selected === dest.id;
                const color = DANGER_COLOR[dest.danger];
                return (
                  <button key={dest.id}
                    onClick={() => !status.onCooldown && setSelected(isSelected ? null : dest.id)}
                    disabled={status.onCooldown}
                    className="text-left transition-all group"
                    style={{
                      padding: "18px",
                      background: isSelected ? "rgba(90,170,48,0.07)" : "rgba(3,5,2,0.98)",
                      border: `1px solid ${isSelected ? "rgba(90,170,48,0.4)" : "rgba(255,255,255,0.07)"}`,
                      clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
                      cursor: status.onCooldown ? "not-allowed" : "pointer",
                      opacity: status.onCooldown ? 0.5 : 1,
                      boxShadow: isSelected ? "0 0 20px rgba(90,170,48,0.08)" : "none",
                    }}
                    onMouseEnter={e => { if (!status.onCooldown && !isSelected) e.currentTarget.style.borderColor = "rgba(90,170,48,0.25)"; }}
                    onMouseLeave={e => { if (!isSelected) e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; }}>

                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-1.5">
                        <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: color, boxShadow: `0 0 6px ${color}`, flexShrink: 0 }} />
                        <span className="font-mono text-[0.55rem] tracking-[1.5px] uppercase" style={{ color }}>
                          {DANGER_LABEL[dest.danger]}
                        </span>
                      </div>
                      {isSelected && (
                        <CheckCircle size={14} style={{ color: "#5aaa30" }} />
                      )}
                    </div>

                    <p className="font-heading text-[1.05rem] tracking-[2px] uppercase mb-1.5" style={{ color: isSelected ? "#5aaa30" : "rgba(255,255,255,0.85)" }}>
                      {dest.name}
                    </p>
                    <p className="font-mono text-[0.6rem] leading-relaxed" style={{ color: "rgba(255,255,255,0.28)" }}>
                      {dest.desc}
                    </p>

                    {isSelected && (
                      <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-1.5">
                        <ChevronRight size={10} style={{ color: "#5aaa30" }} />
                        <span className="font-mono text-[0.58rem] tracking-[1px]" style={{ color: "#5aaa30" }}>Selected — confirm below</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right — confirm panel */}
          <div className="flex flex-col gap-3" style={{ position: "sticky", top: "24px" }}>
            <div style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(3,5,2,0.98)", padding: "22px" }}>
              <p className="font-mono text-[0.55rem] tracking-[4px] uppercase mb-5" style={{ color: "rgba(90,170,48,0.5)" }}>
                // Confirm Teleport
              </p>

              {!selected ? (
                <div className="py-8 text-center">
                  <Zap size={24} style={{ color: "rgba(255,255,255,0.08)", margin: "0 auto 10px" }} />
                  <p className="font-mono text-[0.6rem] tracking-[2px] uppercase opacity-30">Select a destination</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {/* Destination */}
                  <div style={{ padding: "14px", background: "rgba(90,170,48,0.05)", border: "1px solid rgba(90,170,48,0.15)" }}>
                    <p className="font-mono text-[0.55rem] tracking-[2px] uppercase mb-1" style={{ color: "rgba(90,170,48,0.5)" }}>Destination</p>
                    <p className="font-heading text-[1.1rem] tracking-[2px] uppercase" style={{ color: "#5aaa30" }}>
                      {selectedDest?.name}
                    </p>
                    <p className="font-mono text-[0.58rem] mt-1" style={{ color: "rgba(255,255,255,0.25)" }}>
                      {selectedDest?.desc}
                    </p>
                  </div>

                  {/* Cost */}
                  <div className="flex items-center justify-between px-4 py-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    <span className="font-mono text-[0.62rem]" style={{ color: "rgba(255,255,255,0.4)" }}>Cost</span>
                    <div className="flex items-center gap-1.5">
                      <FragmentIcon size={12} color={status.canAfford ? "#5aaa30" : "#f43f5e"} />
                      <span className="font-mono text-[0.85rem] font-bold"
                        style={{ color: status.canAfford ? "#5aaa30" : "#f43f5e" }}>
                        {status.cost === 0 ? "FREE" : status.cost.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Safety checkbox */}
                  <div>
                    <p className="font-mono text-[0.55rem] tracking-[3px] uppercase mb-2" style={{ color: "rgba(255,255,255,0.25)" }}>
                      Safety Check
                    </p>
                    <button onClick={() => setConfirmed(v => !v)}
                      className="flex items-start gap-3 w-full text-left transition-all p-3"
                      style={{
                        background: confirmed ? "rgba(90,170,48,0.06)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${confirmed ? "rgba(90,170,48,0.3)" : "rgba(255,255,255,0.07)"}`,
                      }}>
                      <div style={{
                        width: "16px", height: "16px", flexShrink: 0, marginTop: "2px",
                        background: confirmed ? "#5aaa30" : "rgba(255,255,255,0.06)",
                        border: `1px solid ${confirmed ? "#5aaa30" : "rgba(255,255,255,0.15)"}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        borderRadius: "2px",
                      }}>
                        {confirmed && <span style={{ color: "#000", fontSize: "10px", fontWeight: 900 }}>✓</span>}
                      </div>
                      <span className="font-mono text-[0.6rem] leading-relaxed" style={{ color: "rgba(255,255,255,0.4)" }}>
                        I confirm I have at least 80% HP and 80% Stamina in-game
                      </span>
                    </button>
                  </div>

                  {!status.canAfford && (
                    <div className="flex items-center gap-2 px-3 py-2" style={{ background: "rgba(244,63,94,0.05)", border: "1px solid rgba(244,63,94,0.15)" }}>
                      <AlertTriangle size={11} style={{ color: "#f43f5e", flexShrink: 0 }} />
                      <p className="font-mono text-[0.58rem]" style={{ color: "rgba(244,63,94,0.7)" }}>
                        Insufficient Fossils — need {status.cost.toLocaleString()}
                      </p>
                    </div>
                  )}

                  <button onClick={requestTeleport}
                    disabled={!confirmed || !status.canAfford || requesting || status.onCooldown}
                    className="w-full font-mono text-[0.72rem] tracking-[3px] uppercase py-3.5 flex items-center justify-center gap-2 transition-all"
                    style={{
                      background: (!confirmed || !status.canAfford || status.onCooldown) ? "rgba(255,255,255,0.02)" : "rgba(90,170,48,0.12)",
                      border: `1px solid ${(!confirmed || !status.canAfford || status.onCooldown) ? "rgba(255,255,255,0.06)" : "rgba(90,170,48,0.4)"}`,
                      color: (!confirmed || !status.canAfford || status.onCooldown) ? "rgba(255,255,255,0.2)" : "#5aaa30",
                      cursor: (!confirmed || !status.canAfford || requesting || status.onCooldown) ? "not-allowed" : "pointer",
                    }}>
                    {requesting ? <><RefreshCw size={12} className="animate-spin" /> Processing...</> : <><Zap size={13} /> Request Teleport</>}
                  </button>
                </div>
              )}
            </div>

            {/* Info */}
            <div style={{ padding: "16px", border: "1px solid rgba(255,255,255,0.06)", background: "rgba(3,5,2,0.7)" }}>
              <p className="font-mono text-[0.52rem] tracking-[3px] uppercase mb-3" style={{ color: "rgba(255,255,255,0.18)" }}>How it works</p>
              {[
                "Select a destination on the map",
                "Confirm you have 80%+ HP and Stamina",
                "Pay the Fossil cost",
                "An admin will teleport you in-game shortly",
                "1 hour cooldown after each teleport",
              ].map((s, i) => (
                <div key={i} className="flex items-start gap-2 mb-1.5">
                  <div className="w-4 h-4 flex items-center justify-center font-mono text-[0.5rem] flex-shrink-0 mt-0.5"
                    style={{ background: "rgba(90,170,48,0.08)", border: "1px solid rgba(90,170,48,0.15)", color: "#5aaa30" }}>
                    {i + 1}
                  </div>
                  <p className="font-mono text-[0.58rem] leading-relaxed" style={{ color: "rgba(255,255,255,0.22)" }}>{s}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
