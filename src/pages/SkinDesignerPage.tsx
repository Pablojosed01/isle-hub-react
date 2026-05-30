import { useState, useEffect, useCallback } from "react";
import { Loader2, Save, Trash2, Zap, ChevronDown, ChevronUp, Copy, Check, RotateCcw, Palette } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import { skinsApi, type SkinPreset } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";

const PATREON_TIERS = ["lone_survivor", "pack_hunter", "alpha", "one_above_all"];

interface ColorChannel { R: number; G: number; B: number; A: number }
interface SkinJson {
  bIsFemale: boolean;
  SkinVariation: number;
  PatternIndex: number;
  MaleDisplayColor:  ColorChannel;
  MarkingsColor:     ColorChannel;
  BodyColor:         ColorChannel;
  FlankColor:        ColorChannel;
  UnderbellyColor:   ColorChannel;
  DetailColor:       ColorChannel;
  EyesColor:         ColorChannel;
}

const DEFAULT_CHANNEL: ColorChannel = { R: -99999, G: -99999, B: -99999, A: -999 };
const DEFAULT_SKIN: SkinJson = {
  bIsFemale: false, SkinVariation: 0, PatternIndex: 0,
  MaleDisplayColor:  { ...DEFAULT_CHANNEL },
  MarkingsColor:     { ...DEFAULT_CHANNEL },
  BodyColor:         { ...DEFAULT_CHANNEL },
  FlankColor:        { ...DEFAULT_CHANNEL },
  UnderbellyColor:   { ...DEFAULT_CHANNEL },
  DetailColor:       { ...DEFAULT_CHANNEL },
  EyesColor:         { ...DEFAULT_CHANNEL },
};

const COLOR_ZONES = [
  { key: "MaleDisplayColor", label: "Primary",   hint: "Main body color" },
  { key: "MarkingsColor",    label: "Markings",  hint: "Stripes & spots" },
  { key: "BodyColor",        label: "Body",      hint: "Secondary body" },
  { key: "FlankColor",       label: "Flank",     hint: "Side panels" },
  { key: "UnderbellyColor",  label: "Underbelly",hint: "Belly region" },
  { key: "DetailColor",      label: "Detail",    hint: "Claws & scales" },
  { key: "EyesColor",        label: "Eyes",      hint: "Iris color" },
] as const;

function isleToHex(r: number, g: number, b: number): string {
  if (r < -900) return "#444444";
  const toU8 = (v: number) => Math.min(255, Math.max(0, Math.round(v * 255)));
  return "#" + [toU8(r), toU8(g), toU8(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function hexToIsle(hex: string): { R: number; G: number; B: number } {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return { R: +r.toFixed(3), G: +g.toFixed(3), B: +b.toFixed(3) };
}
function isDefault(ch: ColorChannel) { return ch.R < -900; }
function getAlpha(ch: ColorChannel) { return ch.A < 0 ? 1 : ch.A; }

function PresetColorBar({ skinJson }: { skinJson: Record<string, any> }) {
  return (
    <div className="flex h-3 overflow-hidden" style={{ clipPath: "polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%)" }}>
      {COLOR_ZONES.map(({ key }) => {
        const ch = skinJson[key] as ColorChannel | undefined;
        const hex = ch && !isDefault(ch) ? isleToHex(ch.R, ch.G, ch.B) : null;
        return (
          <div key={key} className="flex-1 h-full" style={{ background: hex ?? "rgba(255,255,255,0.06)" }} />
        );
      })}
    </div>
  );
}

export default function SkinDesignerPage() {
  const { user } = useAuthStore();
  const hasAccess = user?.role === "admin" || user?.role === "moderator"
    || PATREON_TIERS.includes(user?.patreon_tier ?? "");

  const [skin, setSkin]         = useState<SkinJson>(DEFAULT_SKIN);
  const [rawMode, setRawMode]   = useState(false);
  const [rawJson, setRawJson]   = useState("");
  const [rawErr, setRawErr]     = useState("");
  const [presets, setPresets]   = useState<SkinPreset[]>([]);
  const [loadingPresets, setLoadingPresets] = useState(true);
  const [saveName, setSaveName] = useState("");
  const [saving, setSaving]     = useState(false);
  const [applying, setApplying] = useState(false);
  const [copied, setCopied]     = useState(false);
  const [confirmDeletePreset, setConfirmDeletePreset] = useState<SkinPreset | null>(null);
  const [deletingPreset, setDeletingPreset]           = useState(false);

  const loadPresets = useCallback(async () => {
    if (!hasAccess) return;
    setLoadingPresets(true);
    try { setPresets(await skinsApi.presets()); }
    catch { /* silent */ }
    finally { setLoadingPresets(false); }
  }, [hasAccess]);

  useEffect(() => { loadPresets(); }, [loadPresets]);
  useEffect(() => { if (rawMode) setRawJson(JSON.stringify(skin, null, 2)); }, [rawMode]);

  function setColorZone(key: string, hex: string, enabled: boolean) {
    if (!enabled) {
      setSkin(prev => ({ ...prev, [key]: { R: -99999, G: -99999, B: -99999, A: -999 } }));
    } else {
      const isle = hexToIsle(hex);
      setSkin(prev => ({ ...prev, [key]: { ...isle, A: 1 } }));
    }
  }
  function setAlpha(key: string, alpha: number) {
    setSkin(prev => ({ ...prev, [key]: { ...(prev as any)[key], A: +alpha.toFixed(2) } }));
  }
  function applyRawJson() {
    try {
      const parsed = JSON.parse(rawJson);
      setSkin({ ...DEFAULT_SKIN, ...parsed });
      setRawErr(""); setRawMode(false);
      toast.success("JSON applied.");
    } catch { setRawErr("Invalid JSON"); }
  }
  async function savePreset() {
    if (!saveName.trim()) return;
    setSaving(true);
    try {
      const preset = await skinsApi.save(saveName.trim(), skin as any);
      setPresets(prev => [preset, ...prev]);
      setSaveName("");
      toast.success("Preset saved.");
    } catch { toast.error("Failed to save preset."); }
    setSaving(false);
  }
  async function deletePreset(id: string) {
    setDeletingPreset(true);
    try {
      await skinsApi.delete(id);
      setPresets(prev => prev.filter(p => p.id !== id));
      toast.success("Preset deleted.");
    } catch { toast.error("Failed to delete preset."); }
    finally { setDeletingPreset(false); setConfirmDeletePreset(null); }
  }
  function loadPreset(preset: SkinPreset) {
    setSkin({ ...DEFAULT_SKIN, ...preset.skin_json });
    toast.success(`Loaded "${preset.name}"`);
  }
  async function applySkin() {
    setApplying(true);
    try {
      await skinsApi.apply();
      toast.success("Skin applied to your dino!");
    } catch (err: any) {
      if (err?.message?.includes("rcon_unavailable") || err?.message?.includes("503")) {
        toast.error("Server offline — apply will work once the game server is live.");
      } else {
        toast.error(err?.message ?? "Apply failed.");
      }
    }
    setApplying(false);
  }
  function copyJson() {
    navigator.clipboard.writeText(JSON.stringify(skin, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  function resetAll() {
    setSkin(DEFAULT_SKIN);
    toast.success("All zones reset to default.");
  }

  const activeZones = COLOR_ZONES.filter(({ key }) => !isDefault((skin as any)[key]));

  if (!hasAccess) {
    return (
      <AppLayout>
        <div className="relative -m-5 sm:-m-6 lg:-m-8 min-h-screen flex items-center justify-center" style={{
          backgroundImage: "url('/banner-dashboard.png')",
          backgroundSize: "cover",
          backgroundPosition: "center 60%",
        }}>
          <div className="absolute inset-0" style={{
            background: "linear-gradient(145deg,rgba(3,5,2,0.97) 0%,rgba(5,8,3,0.96) 40%,rgba(4,7,2,0.93) 70%,rgba(3,5,2,0.87) 100%)",
          }} />
          <div className="relative z-10 text-center max-w-md px-8">
            <div className="w-16 h-16 flex items-center justify-center mx-auto mb-6"
              style={{ background: "rgba(212,82,10,0.1)", border: "1px solid rgba(212,82,10,0.3)" }}>
              <Palette size={28} style={{ color: "#d4520a" }} />
            </div>
            <p className="font-mono text-[0.68rem] tracking-[5px] uppercase mb-2" style={{ color: "#5aaa30" }}>// Patreon Only</p>
            <h2 className="font-heading text-[2rem] tracking-[3px] uppercase text-isle-text1 mb-4">Skin Designer</h2>
            <p className="font-mono text-[0.78rem] text-isle-text3 leading-relaxed mb-6">
              Custom skin design is available to Patreon supporters. Subscribe to access the designer and apply skins live to your in-game dinosaur.
            </p>
            <a href="/patreon"
              className="inline-flex items-center gap-2 px-8 py-3.5 font-mono text-[0.78rem] tracking-[3px] uppercase font-bold text-black transition-all hover:brightness-110"
              style={{
                background: "linear-gradient(135deg,#d4520a,#e87a28)",
                clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
                boxShadow: "0 0 24px rgba(212,82,10,0.4)",
              }}>
              View Patreon Tiers
            </a>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="relative -m-5 sm:-m-6 lg:-m-8 min-h-screen overflow-hidden" style={{
        backgroundImage: "url('/banner-dashboard.png')",
        backgroundSize: "cover",
        backgroundPosition: "center 60%",
        backgroundRepeat: "no-repeat",
      }}>
        {/* Overlays */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: "linear-gradient(145deg,rgba(3,5,2,0.97) 0%,rgba(5,8,3,0.96) 40%,rgba(4,7,2,0.93) 70%,rgba(3,5,2,0.87) 100%)",
          zIndex: 0,
        }} />
        <div className="absolute inset-0 pointer-events-none" style={{
          background: "radial-gradient(ellipse 60% 50% at 10% 90%,rgba(212,82,10,0.1) 0%,transparent 60%)",
          zIndex: 0,
        }} />
        <div className="absolute inset-0 pointer-events-none" style={{
          zIndex: 0, opacity: 0.016,
          backgroundImage: "radial-gradient(rgba(212,82,10,1) 1px,transparent 1px)",
          backgroundSize: "36px 36px",
        }} />

        {confirmDeletePreset && (
          <ConfirmModal
            title="Delete Preset"
            description={`Delete "${confirmDeletePreset.name}"? This cannot be undone.`}
            confirmLabel="Delete"
            loading={deletingPreset}
            onConfirm={() => deletePreset(confirmDeletePreset.id)}
            onCancel={() => setConfirmDeletePreset(null)}
          />
        )}
        <div className="relative p-5 sm:p-6 lg:p-8" style={{ zIndex: 1 }}>

          {/* ── Page header ── */}
          <div className="mb-8">
            <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Patreon</p>
            <div className="flex items-end justify-between gap-4 mb-4">
              <h1 className="font-heading text-[2.4rem] tracking-[4px] uppercase text-isle-text1 leading-none">
                Skin Designer
              </h1>
              <button onClick={resetAll}
                className="flex items-center gap-1.5 font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 hover:text-red-400 transition-colors mb-1">
                <RotateCcw size={11} /> Reset All
              </button>
            </div>

            {/* Live palette preview strip */}
            <div className="relative overflow-hidden"
              style={{
                clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))",
                background: "rgba(4,6,3,0.9)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}>
              <div className="p-3 pb-2">
                <p className="font-mono text-[0.58rem] tracking-[3px] uppercase mb-2.5" style={{ color: "rgba(255,255,255,0.2)" }}>
                  Live Palette — {activeZones.length}/{COLOR_ZONES.length} zones active
                </p>
                <div className="flex gap-1.5 mb-1">
                  {COLOR_ZONES.map(({ key, label }) => {
                    const ch = (skin as any)[key] as ColorChannel;
                    const enabled = !isDefault(ch);
                    const hex = isleToHex(ch.R, ch.G, ch.B);
                    return (
                      <div key={key} className="flex-1 flex flex-col items-center gap-1.5">
                        <div className="w-full h-9 relative overflow-hidden"
                          style={{
                            clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)",
                            background: enabled ? hex : "rgba(255,255,255,0.04)",
                            border: `1px solid ${enabled ? `${hex}80` : "rgba(255,255,255,0.08)"}`,
                            boxShadow: enabled ? `0 0 12px ${hex}40` : "none",
                          }}>
                          {!enabled && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-full h-[1px]" style={{ background: "rgba(255,255,255,0.1)", transform: "rotate(-20deg) scaleX(2)" }} />
                            </div>
                          )}
                        </div>
                        <span className="font-mono text-[0.52rem] tracking-[1px] uppercase"
                          style={{ color: enabled ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.15)" }}>
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* ── Main grid ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Left: Editor */}
            <div className="lg:col-span-2 flex flex-col gap-4">

              {/* Base settings */}
              <div className="relative overflow-hidden p-5"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
                  background: "rgba(4,6,3,0.92)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}>
                <div className="absolute top-0 left-0 right-0 h-[1px]"
                  style={{ background: "linear-gradient(90deg,rgba(212,82,10,0.4),transparent)" }} />
                <p className="font-mono text-[0.62rem] tracking-[3px] uppercase mb-4" style={{ color: "rgba(255,255,255,0.22)" }}>
                  // Base Settings
                </p>
                <div className="grid grid-cols-3 gap-4">
                  {/* Gender */}
                  <div>
                    <label className="font-mono text-[0.62rem] tracking-[2px] uppercase block mb-2" style={{ color: "rgba(255,255,255,0.3)" }}>
                      Gender
                    </label>
                    <div className="flex gap-2">
                      {(["Male", "Female"] as const).map(g => (
                        <button key={g} onClick={() => setSkin(prev => ({ ...prev, bIsFemale: g === "Female" }))}
                          className="flex-1 py-2 font-mono text-[0.72rem] tracking-[1.5px] uppercase transition-all"
                          style={{
                            clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)",
                            background: (g === "Female") === skin.bIsFemale
                              ? "rgba(212,82,10,0.15)"
                              : "rgba(255,255,255,0.03)",
                            border: `1px solid ${(g === "Female") === skin.bIsFemale ? "rgba(212,82,10,0.5)" : "rgba(255,255,255,0.08)"}`,
                            color: (g === "Female") === skin.bIsFemale ? "#d4520a" : "rgba(255,255,255,0.35)",
                          }}>
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Variation */}
                  <div>
                    <label className="font-mono text-[0.62rem] tracking-[2px] uppercase block mb-2" style={{ color: "rgba(255,255,255,0.3)" }}>
                      Variation (0–8)
                    </label>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setSkin(p => ({ ...p, SkinVariation: Math.max(0, p.SkinVariation - 1) }))}
                        className="w-8 h-9 flex items-center justify-center font-mono text-lg transition-all hover:text-isle-text1"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }}>
                        −
                      </button>
                      <div className="flex-1 text-center py-2 font-heading text-[1.2rem] tracking-[2px]"
                        style={{
                          clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)",
                          background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", color: "#d4520a",
                        }}>
                        {skin.SkinVariation}
                      </div>
                      <button onClick={() => setSkin(p => ({ ...p, SkinVariation: Math.min(8, p.SkinVariation + 1) }))}
                        className="w-8 h-9 flex items-center justify-center font-mono text-lg transition-all hover:text-isle-text1"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }}>
                        +
                      </button>
                    </div>
                  </div>

                  {/* Pattern */}
                  <div>
                    <label className="font-mono text-[0.62rem] tracking-[2px] uppercase block mb-2" style={{ color: "rgba(255,255,255,0.3)" }}>
                      Pattern (0–8)
                    </label>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setSkin(p => ({ ...p, PatternIndex: Math.max(0, p.PatternIndex - 1) }))}
                        className="w-8 h-9 flex items-center justify-center font-mono text-lg transition-all hover:text-isle-text1"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }}>
                        −
                      </button>
                      <div className="flex-1 text-center py-2 font-heading text-[1.2rem] tracking-[2px]"
                        style={{
                          clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)",
                          background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", color: "#d4520a",
                        }}>
                        {skin.PatternIndex}
                      </div>
                      <button onClick={() => setSkin(p => ({ ...p, PatternIndex: Math.min(8, p.PatternIndex + 1) }))}
                        className="w-8 h-9 flex items-center justify-center font-mono text-lg transition-all hover:text-isle-text1"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }}>
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Color zones */}
              <div className="relative overflow-hidden"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
                  background: "rgba(4,6,3,0.92)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}>
                <div className="absolute top-0 left-0 right-0 h-[1px]"
                  style={{ background: "linear-gradient(90deg,rgba(212,82,10,0.4),transparent)" }} />
                <div className="p-5">
                  <p className="font-mono text-[0.62rem] tracking-[3px] uppercase mb-5" style={{ color: "rgba(255,255,255,0.22)" }}>
                    // Color Zones
                  </p>

                  <div className="flex flex-col gap-1">
                    {COLOR_ZONES.map(({ key, label, hint }, idx) => {
                      const ch = (skin as any)[key] as ColorChannel;
                      const enabled = !isDefault(ch);
                      const hex = enabled ? isleToHex(ch.R, ch.G, ch.B) : "#444444";
                      const alpha = getAlpha(ch);

                      return (
                        <div key={key}
                          className="group relative overflow-hidden transition-all duration-200"
                          style={{
                            background: enabled
                              ? `linear-gradient(90deg,${hex}10 0%,rgba(4,6,3,0.5) 40%)`
                              : "rgba(255,255,255,0.01)",
                            border: `1px solid ${enabled ? `${hex}28` : "rgba(255,255,255,0.05)"}`,
                            borderBottom: idx < COLOR_ZONES.length - 1 ? undefined : undefined,
                          }}>
                          {enabled && (
                            <div className="absolute left-0 top-0 bottom-0 w-[2px]"
                              style={{ background: `linear-gradient(180deg,${hex} 0%,${hex}50 100%)` }} />
                          )}

                          <div className="flex items-center gap-4 px-4 py-3.5">

                            {/* Color swatch — clickable label wrapping hidden input */}
                            <label className="relative cursor-pointer flex-shrink-0 group/swatch">
                              <input type="color" value={hex === "#444444" ? "#7a4a2a" : hex}
                                onChange={e => setColorZone(key, e.target.value, true)}
                                onClick={() => { if (!enabled) setColorZone(key, "#7a4a2a", true); }}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                              <div className="w-14 h-10 relative overflow-hidden transition-all duration-200"
                                style={{
                                  clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
                                  background: enabled ? hex : "rgba(255,255,255,0.04)",
                                  border: `1px solid ${enabled ? `${hex}80` : "rgba(255,255,255,0.1)"}`,
                                  boxShadow: enabled ? `0 0 16px ${hex}35, inset 0 0 10px ${hex}20` : "none",
                                }}>
                                {!enabled && (
                                  <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="w-5 h-[1px]" style={{ background: "rgba(255,255,255,0.2)", transform: "rotate(-35deg) scaleX(3)" }} />
                                  </div>
                                )}
                                {enabled && (
                                  <div className="absolute inset-0 opacity-0 group-hover/swatch:opacity-100 transition-opacity flex items-center justify-center"
                                    style={{ background: "rgba(0,0,0,0.3)" }}>
                                    <span className="font-mono text-[0.5rem] tracking-[1px] text-white uppercase">Edit</span>
                                  </div>
                                )}
                              </div>
                            </label>

                            {/* Label + hex */}
                            <div className="w-28 flex-shrink-0">
                              <p className="font-mono text-[0.78rem] tracking-[1px] uppercase font-bold"
                                style={{ color: enabled ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.3)" }}>
                                {label}
                              </p>
                              <p className="font-mono text-[0.6rem]" style={{ color: enabled ? `${hex}cc` : "rgba(255,255,255,0.18)" }}>
                                {enabled ? hex.toUpperCase() : hint}
                              </p>
                            </div>

                            {/* Toggle */}
                            <button
                              onClick={() => setColorZone(key, hex, !enabled)}
                              className="flex-shrink-0 w-10 h-5 relative transition-all duration-200"
                              title={enabled ? "Disable zone" : "Enable zone"}>
                              <div className="absolute inset-0 transition-all duration-200"
                                style={{
                                  clipPath: "polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,4px 100%,0 calc(100% - 4px))",
                                  background: enabled ? "rgba(90,170,48,0.25)" : "rgba(255,255,255,0.06)",
                                  border: `1px solid ${enabled ? "rgba(90,170,48,0.5)" : "rgba(255,255,255,0.12)"}`,
                                }} />
                              <div className="absolute top-0.5 transition-all duration-200 w-3.5 h-3.5"
                                style={{
                                  left: enabled ? "calc(100% - 16px)" : "2px",
                                  background: enabled ? "#5aaa30" : "rgba(255,255,255,0.2)",
                                  clipPath: "polygon(0 0,calc(100% - 3px) 0,100% 3px,100% 100%,3px 100%,0 calc(100% - 3px))",
                                  boxShadow: enabled ? "0 0 6px rgba(90,170,48,0.6)" : "none",
                                }} />
                            </button>

                            {/* Alpha control */}
                            {enabled ? (
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <span className="font-mono text-[0.58rem] uppercase flex-shrink-0" style={{ color: "rgba(255,255,255,0.25)" }}>
                                  Alpha
                                </span>
                                <div className="relative flex-1 h-2">
                                  <div className="absolute inset-0" style={{ background: "rgba(255,255,255,0.06)" }} />
                                  <div className="absolute inset-y-0 left-0 transition-all"
                                    style={{ width: `${alpha * 100}%`, background: `linear-gradient(to right,${hex}80,${hex})` }} />
                                  <input type="range" min={0} max={1} step={0.01} value={alpha}
                                    onChange={e => setAlpha(key, Number(e.target.value))}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                                </div>
                                <span className="font-mono text-[0.6rem] flex-shrink-0 w-8 text-right"
                                  style={{ color: "rgba(255,255,255,0.35)" }}>
                                  {alpha.toFixed(2)}
                                </span>
                                <button onClick={() => setColorZone(key, hex, false)}
                                  className="flex-shrink-0 p-1 transition-colors hover:text-red-400"
                                  style={{ color: "rgba(255,255,255,0.2)" }}
                                  title="Reset to default">
                                  <RotateCcw size={10} />
                                </button>
                              </div>
                            ) : (
                              <p className="flex-1 font-mono text-[0.62rem] uppercase tracking-[1px]"
                                style={{ color: "rgba(255,255,255,0.18)" }}>
                                Default (game-defined)
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Raw JSON */}
              <div style={{
                clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
                border: "1px solid rgba(255,255,255,0.07)",
                background: "rgba(4,6,3,0.88)",
              }}>
                <button onClick={() => setRawMode(r => !r)}
                  className="w-full flex items-center justify-between px-5 py-3.5 font-mono text-[0.68rem] tracking-[2px] uppercase text-isle-text3 hover:text-isle-text1 transition-colors">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5" style={{ background: "#5aaa30", boxShadow: "0 0 4px #5aaa30" }} />
                    Raw JSON Mode
                  </div>
                  {rawMode ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
                {rawMode && (
                  <div className="px-5 pb-5">
                    <p className="font-mono text-[0.62rem] text-isle-text3 mb-3">
                      Paste The Isle JSON directly to import a skin configuration.
                    </p>
                    <textarea rows={10} value={rawJson} onChange={e => { setRawJson(e.target.value); setRawErr(""); }}
                      className="w-full px-4 py-3 font-mono text-[0.72rem] outline-none resize-y"
                      style={{
                        background: "rgba(0,0,0,0.5)",
                        border: "1px solid rgba(90,170,48,0.2)",
                        color: "#5aaa30",
                        clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                      }} />
                    {rawErr && <p className="font-mono text-[0.65rem] text-red-400 mt-2">{rawErr}</p>}
                    <div className="flex gap-3 mt-3">
                      <button onClick={applyRawJson}
                        className="px-5 py-2.5 font-mono text-[0.72rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110"
                        style={{
                          background: "linear-gradient(135deg,#5aaa30,#4a8a22)",
                          clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
                        }}>
                        Apply JSON
                      </button>
                      <button onClick={copyJson}
                        className="flex items-center gap-2 px-5 py-2.5 font-mono text-[0.72rem] tracking-[2px] uppercase transition-all hover:text-isle-text1"
                        style={{
                          border: "1px solid rgba(255,255,255,0.1)",
                          color: "rgba(255,255,255,0.4)",
                          clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
                        }}>
                        {copied ? <Check size={11} /> : <Copy size={11} />}
                        {copied ? "Copied!" : "Copy JSON"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Panel */}
            <div className="flex flex-col gap-4">

              {/* Apply */}
              <div className="relative overflow-hidden p-5"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
                  background: "linear-gradient(135deg,rgba(212,82,10,0.12) 0%,rgba(4,6,3,0.92) 60%)",
                  border: "1px solid rgba(212,82,10,0.3)",
                }}>
                <div className="absolute top-0 left-0 right-0 h-[2px]"
                  style={{ background: "linear-gradient(90deg,#d4520a,#d4520a50 50%,transparent)", boxShadow: "0 0 12px rgba(212,82,10,0.5)" }} />
                <div className="absolute inset-0 pointer-events-none"
                  style={{ background: "radial-gradient(ellipse 80% 80% at 0% 0%,rgba(212,82,10,0.06) 0%,transparent 70%)" }} />

                <p className="font-mono text-[0.62rem] tracking-[3px] uppercase mb-2 relative z-10" style={{ color: "rgba(212,82,10,0.7)" }}>// Apply</p>
                <p className="font-mono text-[0.7rem] text-isle-text3 mb-5 leading-relaxed relative z-10">
                  Push this design to your currently in-game dino. Requires an active server connection.
                </p>
                <button onClick={applySkin} disabled={applying}
                  className="relative z-10 w-full flex items-center justify-center gap-2.5 py-3.5 font-mono text-[0.8rem] tracking-[3px] uppercase font-bold text-black disabled:opacity-50 transition-all hover:brightness-110 active:scale-[0.98]"
                  style={{
                    background: applying ? "rgba(212,82,10,0.6)" : "linear-gradient(135deg,#d4520a,#e87a28)",
                    clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
                    boxShadow: "0 0 20px rgba(212,82,10,0.4)",
                  }}>
                  {applying ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                  {applying ? "Applying..." : "Apply to Live Dino"}
                </button>
                <p className="relative z-10 font-mono text-[0.58rem] text-isle-text3 mt-2.5 text-center opacity-60">
                  Server offline — available soon
                </p>
              </div>

              {/* Summary card */}
              <div className="relative overflow-hidden p-4"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
                  background: "rgba(4,6,3,0.92)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}>
                <p className="font-mono text-[0.6rem] tracking-[3px] uppercase mb-3" style={{ color: "rgba(255,255,255,0.2)" }}>
                  // Current Config
                </p>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {[
                    { label: "Gender",    value: skin.bIsFemale ? "Female" : "Male" },
                    { label: "Variation", value: `#${skin.SkinVariation}` },
                    { label: "Pattern",   value: `#${skin.PatternIndex}` },
                  ].map(({ label, value }) => (
                    <div key={label} className="text-center p-2"
                      style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <p className="font-heading text-[0.9rem] tracking-[1px]" style={{ color: "#d4520a" }}>{value}</p>
                      <p className="font-mono text-[0.55rem] uppercase" style={{ color: "rgba(255,255,255,0.25)" }}>{label}</p>
                    </div>
                  ))}
                </div>
                <PresetColorBar skinJson={skin as any} />
                <div className="flex justify-between mt-2">
                  <span className="font-mono text-[0.58rem]" style={{ color: "rgba(255,255,255,0.2)" }}>
                    {activeZones.length} active zones
                  </span>
                  <button onClick={copyJson}
                    className="flex items-center gap-1 font-mono text-[0.6rem] uppercase tracking-[1px] transition-colors hover:text-isle-text1"
                    style={{ color: "rgba(255,255,255,0.25)" }}>
                    {copied ? <Check size={9} /> : <Copy size={9} />}
                    {copied ? "Copied" : "Copy JSON"}
                  </button>
                </div>
              </div>

              {/* Save preset */}
              <div className="relative overflow-hidden p-5"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
                  background: "rgba(4,6,3,0.92)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}>
                <div className="absolute top-0 left-0 right-0 h-[1px]"
                  style={{ background: "linear-gradient(90deg,rgba(255,255,255,0.08),transparent)" }} />
                <p className="font-mono text-[0.62rem] tracking-[3px] uppercase mb-3" style={{ color: "rgba(255,255,255,0.22)" }}>
                  // Save Preset
                </p>
                <div className="flex gap-2">
                  <input value={saveName} onChange={e => setSaveName(e.target.value.slice(0, 40))}
                    placeholder="Preset name..."
                    className="flex-1 px-3 py-2 font-mono text-[0.76rem] text-isle-text1 outline-none transition-colors"
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.09)",
                      clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)",
                    }}
                    onFocus={e => e.currentTarget.style.borderColor = "rgba(90,170,48,0.3)"}
                    onBlur={e => e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"}
                    onKeyDown={e => e.key === "Enter" && savePreset()} />
                  <button onClick={savePreset} disabled={saving || !saveName.trim()}
                    className="px-3 py-2 flex items-center justify-center transition-all hover:brightness-110 disabled:opacity-40"
                    style={{
                      background: saveName.trim() ? "rgba(90,170,48,0.15)" : "rgba(255,255,255,0.04)",
                      border: `1px solid ${saveName.trim() ? "rgba(90,170,48,0.4)" : "rgba(255,255,255,0.08)"}`,
                      color: saveName.trim() ? "#5aaa30" : "rgba(255,255,255,0.2)",
                    }}>
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  </button>
                </div>
              </div>

              {/* Presets list */}
              <div className="flex-1 relative overflow-hidden"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
                  background: "rgba(4,6,3,0.92)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}>
                <div className="p-5">
                  <p className="font-mono text-[0.62rem] tracking-[3px] uppercase mb-4" style={{ color: "rgba(255,255,255,0.22)" }}>
                    // Presets
                    <span className="ml-2" style={{ color: presets.length >= 20 ? "#d4520a" : "rgba(255,255,255,0.25)" }}>
                      ({presets.length}/20)
                    </span>
                  </p>

                  {loadingPresets ? (
                    <div className="flex justify-center py-6">
                      <Loader2 size={16} className="animate-spin" style={{ color: "rgba(255,255,255,0.2)" }} />
                    </div>
                  ) : presets.length === 0 ? (
                    <div className="text-center py-6">
                      <Palette size={24} className="mx-auto mb-3" style={{ color: "rgba(255,255,255,0.08)" }} />
                      <p className="font-mono text-[0.68rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>
                        No presets saved yet
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {presets.map(p => (
                        <div key={p.id}
                          className="group relative overflow-hidden transition-all duration-200 hover:border-white/10"
                          style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                          <div className="px-3 py-2.5">
                            <div className="flex items-center justify-between mb-2">
                              <button onClick={() => loadPreset(p)}
                                className="font-mono text-[0.76rem] text-isle-text1 hover:text-isle-green transition-colors truncate text-left flex-1">
                                {p.name}
                              </button>
                              <button onClick={() => setConfirmDeletePreset(p)}
                                className="flex-shrink-0 p-1 opacity-0 group-hover:opacity-100 transition-all text-isle-text3 hover:text-red-400">
                                <Trash2 size={11} />
                              </button>
                            </div>
                            <PresetColorBar skinJson={p.skin_json} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
