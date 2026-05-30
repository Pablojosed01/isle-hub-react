import { useState, useEffect } from "react";
import { Archive, Plus, X, Trash2, Loader2, Info, Star, ShoppingBag, Gift } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import { storageApi, type StoredDino } from "@/lib/api";
import CreateListingModal, { type ListingInitialValues } from "@/components/marketplace/CreateListingModal";
import { SPECIES_SILHOUETTE } from "@/components/svg/SpeciesSilhouettes";
import { type Listing } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";

type Rarity = "common" | "rare" | "legendary";

const RARITY_META: Record<Rarity, { color: string; border: string; bg: string }> = {
  common:    { color: "#aaa",    border: "rgba(170,170,170,0.2)",  bg: "rgba(170,170,170,0.05)" },
  rare:      { color: "#00e5ff", border: "rgba(0,229,255,0.25)",   bg: "rgba(0,229,255,0.05)"   },
  legendary: { color: "#ffd700", border: "rgba(255,215,0,0.25)",   bg: "rgba(255,215,0,0.05)"   },
};

const SPECIES_LIST = [
  "Allosaurus", "Beipiaosaurus", "Carnotaurus", "Ceratosaurus",
  "Deinosuchus", "Diabloceratops", "Dilophosaurus", "Dryosaurus",
  "Gallimimus", "Giganotosaurus", "Herrerasaurus", "Hypsilophodon",
  "Maiasaura", "Omniraptor", "Pachycephalosaurus", "Pteranodon",
  "Spinosaurus", "Stegosaurus", "Tenontosaurus", "Triceratops",
  "Troodon", "Tyrannosaurus",
];

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="font-mono text-[0.63rem] tracking-[1.5px] uppercase text-isle-text3">{label}</span>
        <span className="font-mono text-[0.63rem] text-isle-text2">{value}%</span>
      </div>
      <div className="h-1 w-full bg-white/10">
        <div className="h-full transition-all duration-500"
          style={{ width: `${value}%`, background: color, boxShadow: `0 0 6px ${color}60` }} />
      </div>
    </div>
  );
}

function AddDinoModal({ onClose, onAdd }: { onClose: () => void; onAdd: (dino: StoredDino) => void }) {
  const [species,   setSpecies]   = useState(SPECIES_LIST[0]);
  const [rarity,    setRarity]    = useState<Rarity>("common");
  const [level,     setLevel]     = useState(1);
  const [name,      setName]      = useState("");
  const [stats,     setStats]     = useState({ hunger: 100, thirst: 100, health: 100, stamina: 100 });
  const [growth,    setGrowth]    = useState(100);
  const [prime,     setPrime]     = useState(false);
  const [mutations, setMutations] = useState(0);
  const [saving,    setSaving]    = useState(false);

  async function handleSubmit() {
    setSaving(true);
    try {
      const dino = await storageApi.add({ species, rarity, level, name: name.trim() || undefined, stats, growth, prime, mutations });
      onAdd(dino);
      toast.success(`${species} stored successfully.`);
      onClose();
    } catch (err: any) {
      const map: Record<string, string> = {
        storage_full:    "Storage is full. Upgrade your Patreon tier.",
        invalid_species: "Invalid species.",
        invalid_level:   "Level must be between 1 and 100.",
      };
      toast.error(map[err?.message] ?? "Failed to store dino.");
    } finally {
      setSaving(false);
    }
  }

  const rs = RARITY_META[rarity];
  const fieldClass = "w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.81rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto"
        style={{
          clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,20px 100%,0 calc(100% - 20px))",
          background: "linear-gradient(160deg,#0d0d0d 0%,#111 100%)",
          border: "1px solid rgba(212,82,10,0.25)",
        }}>
        <div className="flex items-center justify-between px-6 py-4 sticky top-0 z-10"
          style={{ background: "rgba(13,13,13,0.95)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="flex items-center gap-3">
            <Archive size={15} style={{ color: "#d4520a" }} />
            <p className="font-heading text-[1rem] tracking-[4px] uppercase text-isle-text1">Store a Dino</p>
          </div>
          <button onClick={onClose} className="text-isle-text3 hover:text-isle-text1 transition-colors"><X size={16} /></button>
        </div>

        <div className="p-6 flex flex-col gap-4">
          {/* Species + Rarity */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">Species</label>
              <select value={species} onChange={e => setSpecies(e.target.value)}
                className={cn(fieldClass, "appearance-none cursor-pointer")}>
                {SPECIES_LIST.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">Rarity</label>
              <select value={rarity} onChange={e => setRarity(e.target.value as Rarity)}
                className={cn(fieldClass, "appearance-none cursor-pointer")}
                style={{ color: rs.color }}>
                <option value="common">Common</option>
                <option value="rare">Rare</option>
                <option value="legendary">Legendary</option>
              </select>
            </div>
          </div>

          {/* Level + Name */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">Level (1-100)</label>
              <input type="number" min={1} max={100} value={level}
                onChange={e => setLevel(Math.min(100, Math.max(1, Number(e.target.value))))}
                className={fieldClass} />
            </div>
            <div>
              <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">
                Nickname <span className="opacity-50">(optional)</span>
              </label>
              <input value={name} onChange={e => setName(e.target.value.slice(0, 32))}
                placeholder="e.g. Big Red"
                className={fieldClass} />
            </div>
          </div>

          {/* Growth + Prime + Mutations */}
          <div>
            <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-3">Dino Properties</label>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-mono text-[0.62rem] uppercase text-isle-text3 mb-1">
                  Growth — <span className="text-isle-text2">{growth}%</span>
                </label>
                <input type="range" min={0} max={100} value={growth} onChange={e => setGrowth(Number(e.target.value))} className="w-full accent-[#5aaa30]" />
              </div>
              <div>
                <label className="block font-mono text-[0.62rem] uppercase text-isle-text3 mb-1">
                  Mutations — <span className="text-isle-text2">{mutations}</span>
                </label>
                <div className="flex items-center gap-2">
                  <button onClick={() => setMutations(m => Math.max(0, m - 1))}
                    className="w-7 h-7 border border-white/10 text-isle-text3 hover:text-isle-text1 font-mono text-sm transition-colors flex items-center justify-center">−</button>
                  <span className="font-mono text-[0.85rem] text-isle-text1 min-w-[1.5rem] text-center">{mutations}</span>
                  <button onClick={() => setMutations(m => Math.min(20, m + 1))}
                    className="w-7 h-7 border border-white/10 text-isle-text3 hover:text-isle-text1 font-mono text-sm transition-colors flex items-center justify-center">+</button>
                </div>
              </div>
              <div>
                <label className="block font-mono text-[0.62rem] uppercase text-isle-text3 mb-1">Prime</label>
                <button onClick={() => setPrime(p => !p)}
                  className="flex items-center gap-1.5 px-3 py-1.5 font-mono text-[0.72rem] transition-all"
                  style={prime
                    ? { background: "rgba(255,215,0,0.12)", border: "1px solid rgba(255,215,0,0.4)", color: "#ffd700" }
                    : { border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.35)" }}>
                  <Star size={10} fill={prime ? "#ffd700" : "none"} />
                  {prime ? "Prime" : "No"}
                </button>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div>
            <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-3">Stats (%)</label>
            <div className="grid grid-cols-2 gap-3">
              {(["health","hunger","thirst","stamina"] as const).map(stat => (
                <div key={stat}>
                  <label className="block font-mono text-[0.62rem] uppercase text-isle-text3 mb-1 capitalize">{stat}</label>
                  <input type="number" min={0} max={100} value={stats[stat]}
                    onChange={e => setStats(s => ({ ...s, [stat]: Math.min(100, Math.max(0, Number(e.target.value))) }))}
                    className={fieldClass} />
                </div>
              ))}
            </div>
          </div>

          <button onClick={handleSubmit} disabled={saving}
            className="flex items-center justify-center gap-2 py-3 font-mono text-[0.82rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110 disabled:opacity-60"
            style={{
              background: "linear-gradient(135deg,#d4520a,#e87a28)",
              clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
            }}>
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Archive size={14} />}
            {saving ? "Storing..." : "Store Dino"}
          </button>
        </div>
      </div>
    </div>
  );
}

function GiftDinoModal({ dino, onClose, onGifted }: {
  dino: StoredDino;
  onClose: () => void;
  onGifted: () => void;
}) {
  const [username, setUsername] = useState("");
  const [saving,   setSaving]   = useState(false);

  async function handleGift() {
    if (!username.trim()) return;
    setSaving(true);
    try {
      await storageApi.gift(dino.id, username.trim());
      toast.success(`${dino.name ?? dino.species} gifted to ${username.trim()}!`);
      onGifted();
      onClose();
    } catch (err: any) {
      const map: Record<string, string> = {
        recipient_not_found:   "Player not found.",
        recipient_storage_full: "Their storage is full.",
        cannot_gift_self:      "You can't gift to yourself.",
        not_found:             "Dino not found.",
      };
      toast.error(map[err?.message] ?? "Failed to gift dino.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm p-7"
        style={{
          clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)",
          background: "#0d0d0d",
          border: "1px solid rgba(90,170,48,0.3)",
        }}>
        <div className="flex items-center gap-3 mb-5">
          <Gift size={15} style={{ color: "#5aaa30" }} />
          <p className="font-heading text-[1rem] tracking-[3px] uppercase text-isle-text1">Gift Dino</p>
        </div>
        <p className="font-mono text-[0.78rem] text-isle-text2 mb-1">
          Sending: <span style={{ color: "#5aaa30" }}>{dino.name ?? dino.species}</span>
        </p>
        <p className="font-mono text-[0.68rem] text-isle-text3 mb-5">
          This will permanently transfer the dino to another player.
        </p>
        <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">
          Recipient Username
        </label>
        <input
          value={username}
          onChange={e => setUsername(e.target.value)}
          placeholder="e.g. BigShins"
          autoFocus
          onKeyDown={e => { if (e.key === "Enter") handleGift(); }}
          className="w-full bg-black/40 border border-white/10 px-3 py-2.5 font-mono text-[0.85rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors mb-5"
          style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }}
        />
        <div className="flex gap-3">
          <button onClick={onClose} disabled={saving}
            className="flex-1 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 hover:text-isle-text1 transition-colors disabled:opacity-40">
            Cancel
          </button>
          <button onClick={handleGift} disabled={saving || !username.trim()}
            className="flex-1 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase font-bold text-black flex items-center justify-center gap-2 transition-all hover:brightness-110 disabled:opacity-40"
            style={{ background: "linear-gradient(135deg,#5aaa30,#7bcc4a)" }}>
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Gift size={12} />}
            {saving ? "Gifting..." : "Gift"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StoragePage() {
  const { updateProfile, user } = useAuthStore();
  const [dinos,    setDinos]    = useState<StoredDino[]>([]);
  const [maxSlots, setMaxSlots] = useState(3);
  const [loading,  setLoading]  = useState(true);
  const [selected, setSelected] = useState<StoredDino | null>(null);
  const [showAdd,  setShowAdd]  = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [confirmRemoveDino, setConfirmRemoveDino] = useState<StoredDino | null>(null);
  const [listingInitial,    setListingInitial]    = useState<ListingInitialValues | null>(null);
  const [giftDino,          setGiftDino]          = useState<StoredDino | null>(null);

  useEffect(() => {
    storageApi.list().then(d => {
      setDinos(d.dinos);
      setMaxSlots(d.maxSlots);
    }).catch(() => toast.error("Failed to load storage."))
      .finally(() => setLoading(false));
  }, []);

  async function handleRemove(id: string) {
    setRemoving(id);
    try {
      await storageApi.remove(id);
      setDinos(prev => prev.filter(d => d.id !== id));
      if (selected?.id === id) setSelected(null);
      toast.success("Dino removed from storage.");
    } catch {
      toast.error("Failed to remove dino.");
    } finally {
      setRemoving(null);
      setConfirmRemoveDino(null);
    }
  }

  function handleListingCreated(listing: Listing, feeCharged: number) {
    updateProfile({ fragments: (user?.fragments ?? 0) - feeCharged });
    toast.success(`${listing.species} listed on marketplace!`);
  }

  const emptySlots = Math.max(0, Math.min(6, maxSlots) - dinos.length);

  return (
    <AppLayout>
      {showAdd && (
        <AddDinoModal
          onClose={() => setShowAdd(false)}
          onAdd={dino => { setDinos(prev => [dino, ...prev]); setSelected(dino); }}
        />
      )}
      {listingInitial && (
        <CreateListingModal
          initialValues={listingInitial}
          onClose={() => setListingInitial(null)}
          onCreated={handleListingCreated}
        />
      )}
      {giftDino && (
        <GiftDinoModal
          dino={giftDino}
          onClose={() => setGiftDino(null)}
          onGifted={() => {
            setDinos(prev => prev.filter(d => d.id !== giftDino.id));
            if (selected?.id === giftDino.id) setSelected(null);
          }}
        />
      )}
      {confirmRemoveDino && (
        <ConfirmModal
          title="Remove Dino"
          description={`Remove ${confirmRemoveDino.name ?? confirmRemoveDino.species} from storage? This cannot be undone.`}
          confirmLabel="Remove"
          loading={removing === confirmRemoveDino.id}
          onConfirm={() => handleRemove(confirmRemoveDino.id)}
          onCancel={() => setConfirmRemoveDino(null)}
        />
      )}

      <div className="relative mb-8 overflow-hidden flex items-center justify-between gap-4 px-7 py-6" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(0,229,255,0.07) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(0,229,255,0.14)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #00e5ff 0%, #00b8d4 20%, rgba(0,229,255,0.12) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(0,229,255,0.35)",
        }} />
        <div>
          <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Vault</p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Dino Storage</h1>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Archive size={13} style={{ color: "rgba(0,229,255,0.6)" }} />
            <span className="font-mono text-[0.72rem]" style={{ color: "rgba(255,255,255,0.3)" }}>{dinos.length} / {maxSlots} slots</span>
          </div>
          {dinos.length < maxSlots && (
            <button onClick={() => setShowAdd(true)}
              className="flex items-center gap-2 px-4 py-2 font-mono text-[0.75rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110"
              style={{
                background: "linear-gradient(135deg,#d4520a,#e87a28)",
                clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))",
              }}>
              <Plus size={12} /> Store Dino
            </button>
          )}
        </div>
      </div>

      {/* Capacity bar */}
      <div className="mb-8 p-4" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex justify-between mb-2">
          <span className="font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-text3">Storage Capacity</span>
          <span className="font-mono text-[0.72rem] text-isle-green">{dinos.length}/{maxSlots}</span>
        </div>
        <div className="h-1.5 w-full bg-white/10">
          <div className="h-full transition-all duration-700"
            style={{
              width: `${maxSlots > 0 ? (dinos.length / maxSlots) * 100 : 0}%`,
              background: "linear-gradient(90deg,#d4520a,#e87a28)",
              boxShadow: "0 0 8px rgba(212,82,10,0.4)",
            }} />
        </div>
        <p className="font-mono text-[0.69rem] text-isle-text3 mt-2">
          Upgrade your Patreon tier to unlock more storage slots.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Dino grid */}
        <div className="lg:col-span-2">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={24} className="animate-spin text-isle-text3" />
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 content-start">
              {dinos.map(dino => {
                const rs = RARITY_META[dino.rarity as Rarity] ?? RARITY_META.common;
                const isSelected = selected?.id === dino.id;
                const Silhouette = SPECIES_SILHOUETTE[dino.species];
                const isLegend = dino.rarity === "legendary";
                return (
                  <button key={dino.id}
                    onClick={() => setSelected(isSelected ? null : dino)}
                    className="text-left transition-all duration-300 hover:-translate-y-1 group relative overflow-hidden"
                    style={{
                      clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)",
                      background: isSelected ? `${rs.color}12` : rs.bg,
                      border: `1px solid ${isSelected ? rs.color : rs.border}`,
                      boxShadow: isSelected ? `0 0 24px ${rs.color}25` : rs.color === "#ffd700" ? "0 0 12px rgba(255,215,0,0.06)" : "none",
                    }}>
                    {isLegend && (
                      <div className="absolute inset-0 pointer-events-none"
                        style={{ background: "linear-gradient(125deg,rgba(255,215,0,0.05) 0%,rgba(0,229,255,0.03) 50%,rgba(255,215,0,0.05) 100%)" }} />
                    )}
                    {isSelected && (
                      <div className="absolute top-0 left-0 right-0 h-[2px]"
                        style={{ background: `linear-gradient(90deg,${rs.color},${rs.color}40,transparent)`, boxShadow: `0 0 8px ${rs.color}` }} />
                    )}
                    <button
                      onClick={e => { e.stopPropagation(); setConfirmRemoveDino(dino); }}
                      disabled={removing === dino.id}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 text-isle-text3 hover:text-red-400 transition-all z-10 disabled:opacity-40">
                      {removing === dino.id ? <Loader2 size={11} className="animate-spin" /> : <X size={11} />}
                    </button>

                    {/* PRIME badge */}
                    {dino.prime && (
                      <div className="absolute top-2 left-2 z-10 flex items-center gap-0.5 px-1 py-0.5"
                        style={{ background: "rgba(255,215,0,0.15)", border: "1px solid rgba(255,215,0,0.4)" }}>
                        <Star size={8} fill="#ffd700" color="#ffd700" />
                        <span className="font-mono text-[0.5rem] tracking-[1px] uppercase" style={{ color: "#ffd700" }}>Prime</span>
                      </div>
                    )}

                    {/* Silhouette */}
                    <div className="relative h-[100px] flex items-end justify-center overflow-hidden mt-1">
                      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3/4 h-3 rounded-full blur-md"
                        style={{ background: `radial-gradient(ellipse, ${rs.color}30 0%, transparent 70%)` }} />
                      {Silhouette ? (
                        <Silhouette fill={rs.color} opacity={isLegend ? 0.88 : dino.rarity === "rare" ? 0.75 : 0.45}
                          className="w-full h-full px-3 py-2 object-contain relative z-[1]" />
                      ) : (
                        <Archive size={32} className="mb-4 opacity-20" style={{ color: rs.color }} />
                      )}
                      <span className="absolute bottom-1.5 right-2 font-mono text-[0.52rem] tracking-[1px] text-isle-text3 z-[2]">
                        Lv.{dino.level}
                      </span>
                    </div>

                    <div className="px-3 pb-3 pt-1 relative z-[1]">
                      <div className="flex items-start justify-between gap-1 mb-0.5">
                        <p className="font-heading text-[0.85rem] tracking-[1.5px] leading-tight" style={{ color: rs.color }}>
                          {dino.name ?? dino.species}
                        </p>
                        <span className="font-mono text-[0.52rem] tracking-[1px] uppercase mt-0.5 px-1 py-0.5 flex-shrink-0"
                          style={{ background: `${rs.color}20`, border: `1px solid ${rs.color}30`, color: rs.color }}>
                          {dino.rarity.slice(0,3).toUpperCase()}
                        </span>
                      </div>
                      {dino.name && (
                        <p className="font-mono text-[0.56rem] text-isle-text3">{dino.species}</p>
                      )}
                      {/* Growth bar */}
                      <div className="mt-1.5">
                        <div className="flex justify-between mb-0.5">
                          <span className="font-mono text-[0.52rem] uppercase text-isle-text3">Growth</span>
                          <span className="font-mono text-[0.52rem] text-isle-text2">{dino.growth}%</span>
                        </div>
                        <div className="h-0.5 w-full bg-white/10">
                          <div className="h-full transition-all"
                            style={{ width: `${dino.growth}%`, background: "#5aaa30", boxShadow: "0 0 4px rgba(90,170,48,0.5)" }} />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}

              {/* Empty slots */}
              {Array.from({ length: emptySlots }).map((_, i) => (
                <div key={`empty-${i}`}
                  className="flex flex-col items-center justify-center h-[160px] cursor-pointer hover:bg-white/[0.02] transition-colors"
                  style={{
                    clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)",
                    background: "rgba(255,255,255,0.01)",
                    border: "1px dashed rgba(255,255,255,0.08)",
                  }}
                  onClick={() => setShowAdd(true)}>
                  <Plus size={18} className="text-isle-text3 opacity-20 mb-2" />
                  <p className="font-mono text-[0.62rem] text-isle-text3 opacity-30">Empty slot</p>
                </div>
              ))}

              {dinos.length >= maxSlots && dinos.length > 0 && (
                <div className="flex flex-col items-center justify-center h-[160px]"
                  style={{
                    clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)",
                    background: "rgba(255,68,68,0.03)",
                    border: "1px dashed rgba(255,68,68,0.15)",
                  }}>
                  <Archive size={18} className="opacity-20 mb-2" style={{ color: "#ff4444" }} />
                  <p className="font-mono text-[0.62rem] opacity-30" style={{ color: "#ff4444" }}>Storage full</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Detail panel */}
        <div>
          {selected ? (() => {
            const rs = RARITY_META[selected.rarity as Rarity] ?? RARITY_META.common;
            return (
              <div className="sticky top-6 p-6"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)",
                  background: "rgba(255,255,255,0.03)",
                  border: `1px solid ${rs.border}`,
                }}>
                <div className="flex items-start justify-between mb-1">
                  <h3 className="font-heading text-[1.3rem] tracking-[2px]" style={{ color: rs.color }}>
                    {selected.name ?? selected.species}
                  </h3>
                  <button onClick={() => setSelected(null)} className="text-isle-text3 hover:text-isle-text1 transition-colors mt-1">
                    <X size={14} />
                  </button>
                </div>
                {selected.name && <p className="font-mono text-[0.72rem] text-isle-text3 mb-1">{selected.species}</p>}

                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="font-mono text-[0.63rem] tracking-[1px] uppercase px-2 py-0.5"
                    style={{ background: `${rs.color}15`, color: rs.color }}>{selected.rarity}</span>
                  <span className="font-mono text-[0.63rem] tracking-[1px] text-isle-text3 py-0.5">Level {selected.level}</span>
                  {selected.prime && (
                    <span className="flex items-center gap-1 font-mono text-[0.63rem] px-2 py-0.5"
                      style={{ background: "rgba(255,215,0,0.12)", border: "1px solid rgba(255,215,0,0.3)", color: "#ffd700" }}>
                      <Star size={8} fill="#ffd700" />PRIME
                    </span>
                  )}
                  {selected.mutations > 0 && (
                    <span className="font-mono text-[0.63rem] px-2 py-0.5"
                      style={{ background: "rgba(147,51,234,0.1)", border: "1px solid rgba(147,51,234,0.25)", color: "#a855f7" }}>
                      {selected.mutations} MUT
                    </span>
                  )}
                </div>

                {/* Growth */}
                <div className="mb-4">
                  <div className="flex justify-between mb-1">
                    <span className="font-mono text-[0.63rem] tracking-[1.5px] uppercase text-isle-text3">Growth</span>
                    <span className="font-mono text-[0.63rem]" style={{ color: "#5aaa30" }}>{selected.growth}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-white/10">
                    <div className="h-full transition-all duration-500"
                      style={{ width: `${selected.growth}%`, background: "#5aaa30", boxShadow: "0 0 8px rgba(90,170,48,0.5)" }} />
                  </div>
                </div>

                <div className="flex flex-col gap-3 mb-5">
                  <StatBar label="Health"  value={selected.stats.health}  color="#d4520a" />
                  <StatBar label="Hunger"  value={selected.stats.hunger}  color="#ff6b00" />
                  <StatBar label="Thirst"  value={selected.stats.thirst}  color="#00e5ff" />
                  <StatBar label="Stamina" value={selected.stats.stamina} color="#ffd700" />
                </div>

                <p className="font-mono text-[0.63rem] text-isle-text3 mb-4">
                  Stored {new Date(selected.stored_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </p>

                {/* List on Market button */}
                <button
                  onClick={() => setListingInitial({
                    species:   selected.species,
                    rarity:    selected.rarity as "common" | "rare" | "legendary",
                    level:     selected.level,
                    growth:    selected.growth,
                    prime:     selected.prime,
                    mutations: selected.mutations,
                    name:      selected.name ?? undefined,
                  })}
                  className="w-full py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase flex items-center justify-center gap-2 transition-all hover:brightness-110 mb-2"
                  style={{
                    background: "linear-gradient(135deg,rgba(212,82,10,0.15),rgba(232,122,40,0.15))",
                    border: "1px solid rgba(212,82,10,0.4)",
                    color: "#e87a28",
                  }}>
                  <ShoppingBag size={12} />
                  List on Market
                </button>

                <button
                  onClick={() => setGiftDino(selected)}
                  className="w-full py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase flex items-center justify-center gap-2 transition-all hover:brightness-110 mb-3"
                  style={{
                    background: "linear-gradient(135deg,rgba(90,170,48,0.12),rgba(123,204,74,0.12))",
                    border: "1px solid rgba(90,170,48,0.35)",
                    color: "#7bcc4a",
                  }}>
                  <Gift size={12} />
                  Gift to Player
                </button>

                <button
                  onClick={() => setConfirmRemoveDino(selected)}
                  disabled={removing === selected.id}
                  className="w-full py-2 font-mono text-[0.72rem] tracking-[2px] uppercase flex items-center justify-center gap-2 transition-colors hover:text-red-400 disabled:opacity-40"
                  style={{ border: "1px solid rgba(255,68,68,0.2)", color: "rgba(255,68,68,0.6)" }}>
                  {removing === selected.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                  Remove from Storage
                </button>
              </div>
            );
          })() : (
            <div className="sticky top-6 flex flex-col items-center justify-center py-16 text-center"
              style={{ background: "rgba(255,255,255,0.01)", border: "1px dashed rgba(255,255,255,0.07)" }}>
              <Info size={24} className="text-isle-text3 opacity-30 mb-3" />
              <p className="font-mono text-[0.75rem] tracking-[2px] uppercase text-isle-text3 opacity-50">
                {dinos.length === 0 ? "No dinos stored" : "Select a dino"}
              </p>
              {dinos.length === 0 && (
                <button onClick={() => setShowAdd(true)}
                  className="mt-4 font-mono text-[0.68rem] tracking-[2px] uppercase text-isle-green hover:brightness-110 transition-colors">
                  + Store your first dino
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
