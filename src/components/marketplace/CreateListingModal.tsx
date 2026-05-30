import { useState, useEffect } from "react";
import { X, Plus, Clock, TrendingUp, Star, Zap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import { marketplaceApi, type Listing, type Rarity, type RecentSales } from "@/lib/api";
import { FragmentIcon } from "@/components/svg/DinoSVGs";
import { cn } from "@/lib/utils";

const SPECIES = [
  "Allosaurus", "Beipiaosaurus", "Carnotaurus", "Ceratosaurus",
  "Deinosuchus", "Diabloceratops", "Dilophosaurus", "Dryosaurus",
  "Gallimimus", "Giganotosaurus", "Herrerasaurus", "Hypsilophodon",
  "Maiasaura", "Omniraptor", "Pachycephalosaurus", "Pteranodon",
  "Spinosaurus", "Stegosaurus", "Tenontosaurus", "Triceratops",
  "Troodon", "Tyrannosaurus",
];

const RARITY_OPTIONS: { value: Rarity; color: string; minPrice: number }[] = [
  { value: "common",    color: "#aaa",    minPrice: 1000  },
  { value: "rare",      color: "#00e5ff", minPrice: 5000  },
  { value: "legendary", color: "#ffd700", minPrice: 20000 },
];

const DURATION_OPTIONS = [
  { hours: 6,  fee: 150,  label: "6h"  },
  { hours: 24, fee: 250,  label: "24h" },
  { hours: 48, fee: 400,  label: "48h" },
  { hours: 72, fee: 600,  label: "72h" },
];

export interface ListingInitialValues {
  species?: string;
  rarity?: Rarity;
  level?: number;
  growth?: number;
  prime?: boolean;
  mutations?: number;
  name?: string;
}

interface Props {
  onClose: () => void;
  onCreated: (listing: Listing, feeCharged: number) => void;
  initialValues?: ListingInitialValues;
}

export default function CreateListingModal({ onClose, onCreated, initialValues }: Props) {
  const { user } = useAuthStore();

  const [species,    setSpecies]    = useState(initialValues?.species    ?? SPECIES[0]);
  const [rarity,     setRarity]     = useState<Rarity>(initialValues?.rarity ?? "common");
  const [level,      setLevel]      = useState(initialValues?.level      ?? 1);
  const [price,      setPrice]      = useState(1000);
  const [duration,   setDuration]   = useState(24);
  const [growth,     setGrowth]     = useState(initialValues?.growth     ?? 100);
  const [prime,      setPrime]      = useState(initialValues?.prime      ?? false);
  const [mutations,  setMutations]  = useState(initialValues?.mutations  ?? 0);
  const [dinoName,   setDinoName]   = useState(initialValues?.name       ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [sales,      setSales]      = useState<RecentSales | null>(null);
  const [loadingSales, setLoadingSales] = useState(false);

  const rarityMeta = RARITY_OPTIONS.find(r => r.value === rarity)!;
  const durationMeta = DURATION_OPTIONS.find(d => d.hours === duration)!;

  useEffect(() => {
    if (price < rarityMeta.minPrice) setPrice(rarityMeta.minPrice);
  }, [rarity]);

  useEffect(() => {
    let cancelled = false;
    setLoadingSales(true);
    setSales(null);
    marketplaceApi.recentSales(species, rarity)
      .then(d => { if (!cancelled) setSales(d); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoadingSales(false); });
    return () => { cancelled = true; };
  }, [species, rarity]);

  async function handleSubmit() {
    if (!user || submitting) return;
    if ((user.fragments ?? 0) < durationMeta.fee) {
      toast.error(`Not enough Fossils. Need ${durationMeta.fee.toLocaleString()} for listing fee.`);
      return;
    }
    if (price < rarityMeta.minPrice) {
      toast.error(`Minimum price for ${rarity} is ${rarityMeta.minPrice.toLocaleString()} Fossils.`);
      return;
    }

    setSubmitting(true);
    try {
      const result = await marketplaceApi.create({
        species, rarity, level, price,
        duration_hours: duration,
        growth, prime, mutations,
        dino_name: dinoName.trim() || undefined,
      });
      const listing: Listing = {
        id: result.id, sellerId: user.id, seller: user.username,
        species, rarity, level, price,
        createdAt: result.createdAt,
        expiresAt: result.expiresAt,
        durationHours: result.durationHours,
        growth, prime, mutations,
        dinoName: dinoName.trim() || null,
      };
      onCreated(listing, result.feeCharged);
      toast.success(`${species} listed for ${price.toLocaleString()} Fossils!`);
      onClose();
    } catch (err: any) {
      const msg = err?.message;
      if (msg === "insufficient_fragments") toast.error("Not enough Fossils.");
      else if (msg === "price_too_low") toast.error(`Minimum price for ${rarity} is ${rarityMeta.minPrice.toLocaleString()}.`);
      else toast.error("Failed to create listing. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass = "w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.81rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto"
        style={{
          clipPath: "polygon(0 0,calc(100% - 24px) 0,100% 24px,100% 100%,24px 100%,0 calc(100% - 24px))",
          background: "linear-gradient(160deg,#0d0d0d 0%,#111 100%)",
          border: "1px solid rgba(212,82,10,0.3)",
        }}>
        <div className="flex items-center justify-between px-6 py-4 sticky top-0 z-10"
          style={{ background: "rgba(13,13,13,0.95)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div>
            <p className="font-mono text-[0.62rem] tracking-[4px] uppercase text-isle-green">// Marketplace</p>
            <p className="font-heading text-[1.1rem] tracking-[3px] uppercase text-isle-text1">List a Dinosaur</p>
          </div>
          <button onClick={onClose} className="text-isle-text3 hover:text-isle-text1 transition-colors"><X size={16} /></button>
        </div>

        <div className="p-6 flex flex-col gap-5">
          {/* Species + Rarity */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">Species</label>
              <select value={species} onChange={e => setSpecies(e.target.value)}
                className={cn(fieldClass, "appearance-none cursor-pointer")}>
                {SPECIES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">Rarity</label>
              <div className="flex flex-col gap-1.5">
                {RARITY_OPTIONS.map(r => (
                  <button key={r.value} onClick={() => setRarity(r.value)}
                    className="flex items-center justify-between px-3 py-1.5 font-mono text-[0.72rem] tracking-[1px] uppercase capitalize transition-all duration-150"
                    style={rarity === r.value
                      ? { background: `${r.color}15`, border: `1px solid ${r.color}50`, color: r.color }
                      : { border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }}>
                    <span>{r.value}</span>
                    <span className="text-[0.6rem] opacity-60">min {(r.minPrice / 1000).toFixed(0)}k</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Recent sales */}
          <div className="px-3 py-3 rounded-sm" style={{ background: "rgba(0,229,255,0.04)", border: "1px solid rgba(0,229,255,0.1)" }}>
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={11} style={{ color: "#00e5ff" }} />
              <span className="font-mono text-[0.65rem] tracking-[2px] uppercase" style={{ color: "#00e5ff" }}>Recent Sales</span>
              {loadingSales && <Loader2 size={10} className="animate-spin opacity-50 ml-auto" />}
            </div>
            {sales && sales.count > 0 ? (
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: "Last", val: sales.last },
                  { label: "Avg",  val: sales.avg  },
                  { label: "Min",  val: sales.min  },
                  { label: "Max",  val: sales.max  },
                ].map(({ label, val }) => val !== undefined && (
                  <div key={label} className="text-center">
                    <p className="font-mono text-[0.58rem] uppercase text-isle-text3">{label}</p>
                    <p className="font-mono text-[0.72rem] text-isle-text1">{(val / 1000).toFixed(1)}k</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-mono text-[0.65rem] text-isle-text3 opacity-60">
                {loadingSales ? "Loading..." : sales?.count === 0 ? "No recent sales data" : "—"}
              </p>
            )}
            {sales && sales.count > 0 && (
              <p className="font-mono text-[0.58rem] text-isle-text3 opacity-40 mt-1">Based on {sales.count} recent sale{sales.count !== 1 ? "s" : ""}</p>
            )}
          </div>

          {/* Level + Price */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">
                Level — <span className="text-isle-text1">{level}</span>
              </label>
              <input type="range" min={1} max={100} value={level} onChange={e => setLevel(Number(e.target.value))} className="w-full accent-[#d4520a]" />
              <div className="flex justify-between font-mono text-[0.58rem] text-isle-text3 mt-0.5"><span>1</span><span>100</span></div>
            </div>
            <div>
              <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">
                Price <span className="opacity-50">(min {rarityMeta.minPrice.toLocaleString()})</span>
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2"><FragmentIcon size={11} color={rarityMeta.color} /></div>
                <input type="number" min={rarityMeta.minPrice} value={price}
                  onChange={e => setPrice(Number(e.target.value))}
                  className={cn(fieldClass, "pl-8")} />
              </div>
            </div>
          </div>

          {/* Growth + Prime + Mutations */}
          <div>
            <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-3">Dino Stats</label>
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
                  {prime ? "Yes" : "No"}
                </button>
              </div>
            </div>
          </div>

          {/* Nickname */}
          <div>
            <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">
              Dino Name <span className="opacity-40">(optional, max 32 chars)</span>
            </label>
            <input value={dinoName} onChange={e => setDinoName(e.target.value.slice(0, 32))}
              placeholder="e.g. Big Red, Alpha Rex..."
              className={fieldClass} />
          </div>

          {/* Duration selector */}
          <div>
            <label className="block font-mono text-[0.66rem] tracking-[2px] uppercase text-isle-text3 mb-2">
              Listing Duration
            </label>
            <div className="grid grid-cols-4 gap-2">
              {DURATION_OPTIONS.map(d => (
                <button key={d.hours} onClick={() => setDuration(d.hours)}
                  className="flex flex-col items-center py-2.5 px-2 font-mono transition-all"
                  style={duration === d.hours
                    ? { background: "rgba(212,82,10,0.15)", border: "1px solid rgba(212,82,10,0.5)", color: "#e87a28" }
                    : { border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }}>
                  <Clock size={12} className="mb-1 opacity-70" />
                  <span className="text-[0.78rem] font-bold">{d.label}</span>
                  <div className="flex items-center gap-0.5 mt-0.5">
                    <FragmentIcon size={8} color={duration === d.hours ? "#e87a28" : "rgba(255,255,255,0.3)"} />
                    <span className="text-[0.6rem] opacity-80">{d.fee}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Fee summary */}
          <div className="flex flex-col gap-1.5 px-4 py-3"
            style={{ background: "rgba(212,82,10,0.06)", border: "1px solid rgba(212,82,10,0.15)" }}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[0.7rem] tracking-[1px] text-isle-text3">Listing Fee ({durationMeta.label})</span>
              <div className="flex items-center gap-1.5">
                <FragmentIcon size={9} color="#e87a28" />
                <span className="font-mono text-[0.76rem] text-isle-orange font-bold">−{durationMeta.fee.toLocaleString()}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[0.7rem] tracking-[1px] text-isle-text3">Your Balance</span>
              <div className="flex items-center gap-1.5">
                <FragmentIcon size={9} color={(user?.fragments ?? 0) >= durationMeta.fee ? "#5aaa30" : "#ff4444"} />
                <span className="font-mono text-[0.76rem]"
                  style={{ color: (user?.fragments ?? 0) >= durationMeta.fee ? "#5aaa30" : "#ff4444" }}>
                  {((user?.fragments ?? 0) - durationMeta.fee).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <button onClick={handleSubmit} disabled={submitting}
            className="flex items-center justify-center gap-2 py-3.5 font-mono text-[0.84rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110 disabled:opacity-60"
            style={{
              background: "linear-gradient(135deg,#d4520a,#e87a28)",
              clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))",
            }}>
            {submitting ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
            {submitting ? "Listing..." : "List Dinosaur"}
          </button>
        </div>
      </div>
    </div>
  );
}
