import { useState, useEffect } from "react";
import { ShoppingBag, Check, X, Clock, ChevronRight, AlertTriangle } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";
import { DINO_DATA } from "@/data/dinoData";
import type { DinoInfo } from "@/data/dinoData";
import { FragmentIcon } from "@/components/svg/DinoSVGs";

// ── Pricing ───────────────────────────────────────────────────────────────────
const DINO_PRICES: Record<string, number> = {
  Allosaurus: 12_000,
  Beipiaosaurus: 3_000,
  Carnotaurus: 15_000,
  Ceratosaurus: 6_000,
  Deinosuchus: 25_000,
  Diabloceratops: 8_000,
  Dilophosaurus: 5_000,
  Dryosaurus: 3_000,
  Gallimimus: 4_000,
  Herrerasaurus: 4_000,
  Hypsilophodon: 2_500,
  Iguanodon: 8_000,
  Megalosaurus: 10_000,
  Omniraptor: 5_000,
  Pachycephalosaurus: 6_000,
  Pteranodon: 10_000,
  Stegosaurus: 12_000,
  Suchomimus: 12_000,
  Therizinosaurus: 20_000,
  Troodon: 5_000,
};

const MUTATION_COST  = 2_500;
const MAX_MUTATIONS  = 6;

const MUTATIONS = [
  { id: "melanistic",         label: "Melanistic",         desc: "Dark, shadow-tone coloring" },
  { id: "albino",             label: "Albino",             desc: "Pure white / pale coloring" },
  { id: "piebald",            label: "Piebald",            desc: "Patchy bicolor pattern" },
  { id: "enhanced_stamina",   label: "Enhanced Stamina",   desc: "+15% stamina pool" },
  { id: "rapid_growth",       label: "Rapid Growth",       desc: "Grows 20% faster from 75%" },
  { id: "thick_hide",         label: "Thick Hide",         desc: "+10% bleed resistance" },
  { id: "keen_senses",        label: "Keen Senses",        desc: "Wider audio & scent range" },
  { id: "pack_synergy",       label: "Pack Synergy",       desc: "+5% damage in pack" },
  { id: "predatory_instinct", label: "Predatory Instinct", desc: "Increased hunger efficiency" },
];

// Only show dinos that are in the shop (have a price, and available !== false)
const SHOP_DINOS: DinoInfo[] = DINO_DATA.filter(
  d => DINO_PRICES[d.species] !== undefined && d.available !== false
);

const DIET_COLOR = {
  carnivore: "#f43f5e",
  herbivore: "#5aaa30",
  omnivore:  "#fb923c",
};

const SIZE_LABEL: Record<string, string> = {
  small: "S", medium: "M", large: "L", massive: "XL",
};

// ── Order history ─────────────────────────────────────────────────────────────
interface Order {
  id: string;
  dino_species: string;
  mutations: string[];
  cost: number;
  status: "pending" | "fulfilled" | "cancelled";
  notes: string | null;
  created_at: string;
  fulfilled_at: string | null;
}

function OrderCard({ order }: { order: Order }) {
  const statusColor = order.status === "fulfilled" ? "#5aaa30" : order.status === "cancelled" ? "#f43f5e" : "#facc15";
  const StatusIcon  = order.status === "fulfilled" ? Check : order.status === "cancelled" ? X : Clock;

  return (
    <div style={{
      padding: "14px 16px",
      border: "1px solid rgba(255,255,255,0.06)",
      background: "rgba(255,255,255,0.02)",
    }}>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[0.72rem] font-bold" style={{ color: "rgba(255,255,255,0.8)" }}>
            {order.dino_species}
          </span>
          {order.mutations.length > 0 && (
            <span className="font-mono text-[0.55rem] tracking-[1px] px-1.5 py-0.5"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.3)" }}>
              {order.mutations.length} mut
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <StatusIcon size={10} style={{ color: statusColor }} />
          <span className="font-mono text-[0.57rem] tracking-[1.5px] uppercase" style={{ color: statusColor }}>
            {order.status}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[0.58rem]" style={{ color: "rgba(255,255,255,0.2)" }}>
          {new Date(order.created_at).toLocaleDateString()}
        </span>
        <div className="flex items-center gap-1">
          <FragmentIcon size={10} color="rgba(90,170,48,0.6)" />
          <span className="font-mono text-[0.62rem]" style={{ color: "rgba(90,170,48,0.6)" }}>
            {order.cost.toLocaleString()}
          </span>
        </div>
      </div>
      {order.notes && (
        <p className="font-mono text-[0.58rem] mt-1.5 pt-1.5 border-t border-white/5"
          style={{ color: "rgba(255,255,255,0.3)" }}>
          {order.notes}
        </p>
      )}
    </div>
  );
}

// ── Purchase panel ────────────────────────────────────────────────────────────
function PurchasePanel({
  dino, onClose, onPurchased,
}: {
  dino: DinoInfo;
  onClose: () => void;
  onPurchased: (order: Order, newBalance: number) => void;
}) {
  const { user, updateProfile } = useAuthStore();
  const [selectedMutations, setSelectedMutations] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const basePrice = DINO_PRICES[dino.species] ?? 0;
  const total     = basePrice + selectedMutations.length * MUTATION_COST;
  const canAfford = (user?.fragments ?? 0) >= total;

  function toggleMutation(id: string) {
    setSelectedMutations(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= MAX_MUTATIONS) {
        toast.error("Maximum 6 mutations per dino");
        return prev;
      }
      return [...prev, id];
    });
  }

  async function purchase() {
    if (!canAfford || loading) return;
    setLoading(true);
    try {
      const data = await api.post<{ order: Order; newBalance: number }>("/dino-shop/order", {
        dinoSpecies: dino.species,
        mutations: selectedMutations,
      });
      updateProfile({ fragments: data.newBalance });
      onPurchased(data.order, data.newBalance);
      toast.success(`Order placed! ${dino.species} will be spawned in-game.`);
    } catch (e: any) {
      toast.error(e.message ?? "Purchase failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={onClose}>
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto" style={{
        background: "rgba(4,7,3,0.98)",
        border: "1px solid rgba(90,170,48,0.2)",
        boxShadow: "0 0 60px rgba(0,0,0,0.8)",
      }}
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-start justify-between p-5 pb-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div>
            <p className="font-mono text-[0.55rem] tracking-[4px] uppercase mb-1" style={{ color: "rgba(90,170,48,0.5)" }}>
              // Dino Order
            </p>
            <h2 className="font-heading text-[1.4rem] tracking-[3px] uppercase" style={{ color: "var(--text-1)" }}>
              {dino.species}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-mono text-[0.58rem] tracking-[1px] uppercase" style={{ color: DIET_COLOR[dino.diet] }}>
                {dino.diet}
              </span>
              <span style={{ color: "rgba(255,255,255,0.15)" }}>·</span>
              <span className="font-mono text-[0.58rem] tracking-[1px] uppercase" style={{ color: "rgba(255,255,255,0.3)" }}>
                {dino.size}
              </span>
              <span style={{ color: "rgba(255,255,255,0.15)" }}>·</span>
              <span className="font-mono text-[0.58rem] tracking-[1px]" style={{ color: "rgba(255,255,255,0.25)" }}>
                75% growth
              </span>
            </div>
          </div>
          <button onClick={onClose} style={{ color: "rgba(255,255,255,0.25)", padding: "4px" }}>
            <X size={16} />
          </button>
        </div>

        <div className="p-5">
          {/* Info notice */}
          <div className="flex items-start gap-2 mb-5 p-3" style={{
            background: "rgba(90,170,48,0.05)",
            border: "1px solid rgba(90,170,48,0.12)",
          }}>
            <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" style={{ color: "rgba(90,170,48,0.5)" }} />
            <p className="font-mono text-[0.6rem] leading-relaxed" style={{ color: "rgba(255,255,255,0.35)" }}>
              Your dino will be spawned in-game by an admin within 24h. You'll receive a notification once it's ready. All dinos start at 75% growth.
            </p>
          </div>

          {/* Mutations */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-3">
              <p className="font-mono text-[0.57rem] tracking-[3px] uppercase" style={{ color: "rgba(255,255,255,0.3)" }}>
                Mutations
              </p>
              <span className="font-mono text-[0.57rem]" style={{ color: "rgba(255,255,255,0.2)" }}>
                {selectedMutations.length}/{MAX_MUTATIONS} — +{(selectedMutations.length * MUTATION_COST).toLocaleString()} ea.
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {MUTATIONS.map(m => {
                const selected = selectedMutations.includes(m.id);
                const disabled = !selected && selectedMutations.length >= MAX_MUTATIONS;
                return (
                  <button key={m.id} onClick={() => !disabled && toggleMutation(m.id)}
                    className="flex items-center justify-between px-3 py-2.5 text-left transition-all"
                    style={{
                      background: selected ? "rgba(90,170,48,0.08)" : "rgba(255,255,255,0.02)",
                      border: `1px solid ${selected ? "rgba(90,170,48,0.3)" : "rgba(255,255,255,0.05)"}`,
                      cursor: disabled ? "not-allowed" : "pointer",
                      opacity: disabled ? 0.4 : 1,
                    }}>
                    <div>
                      <p className="font-mono text-[0.65rem] tracking-[1px]"
                        style={{ color: selected ? "#5aaa30" : "rgba(255,255,255,0.6)" }}>
                        {m.label}
                      </p>
                      <p className="font-mono text-[0.55rem] mt-0.5" style={{ color: "rgba(255,255,255,0.25)" }}>
                        {m.desc}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="font-mono text-[0.58rem]" style={{ color: "rgba(90,170,48,0.5)" }}>
                        +{MUTATION_COST.toLocaleString()}
                      </span>
                      <div style={{
                        width: "16px", height: "16px", borderRadius: "2px", flexShrink: 0,
                        background: selected ? "#5aaa30" : "rgba(255,255,255,0.05)",
                        border: `1px solid ${selected ? "#5aaa30" : "rgba(255,255,255,0.1)"}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        {selected && <Check size={10} style={{ color: "#000" }} />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cost summary */}
          <div className="mb-4 p-4" style={{
            background: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(255,255,255,0.06)",
          }}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[0.62rem]" style={{ color: "rgba(255,255,255,0.35)" }}>Base price</span>
              <span className="font-mono text-[0.62rem]" style={{ color: "rgba(255,255,255,0.5)" }}>{basePrice.toLocaleString()}</span>
            </div>
            {selectedMutations.length > 0 && (
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[0.62rem]" style={{ color: "rgba(255,255,255,0.35)" }}>
                  {selectedMutations.length} mutation{selectedMutations.length > 1 ? "s" : ""}
                </span>
                <span className="font-mono text-[0.62rem]" style={{ color: "rgba(255,255,255,0.5)" }}>
                  +{(selectedMutations.length * MUTATION_COST).toLocaleString()}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between pt-2 mt-1 border-t border-white/5">
              <span className="font-mono text-[0.65rem] font-bold tracking-[1px]" style={{ color: "rgba(255,255,255,0.6)" }}>
                Total
              </span>
              <div className="flex items-center gap-1.5">
                <FragmentIcon size={13} color="#5aaa30" />
                <span className="font-mono text-[0.9rem] font-bold" style={{ color: "#5aaa30" }}>
                  {total.toLocaleString()}
                </span>
              </div>
            </div>
            {!canAfford && (
              <p className="font-mono text-[0.57rem] mt-2" style={{ color: "#f43f5e88" }}>
                Insufficient Fossils — you have {(user?.fragments ?? 0).toLocaleString()}
              </p>
            )}
          </div>

          <button onClick={purchase} disabled={!canAfford || loading}
            className="w-full font-mono text-[0.73rem] tracking-[3px] uppercase py-3.5 transition-all flex items-center justify-center gap-2"
            style={{
              background: !canAfford ? "rgba(255,255,255,0.02)" : "rgba(90,170,48,0.12)",
              border: `1px solid ${!canAfford ? "rgba(255,255,255,0.06)" : "rgba(90,170,48,0.4)"}`,
              color: !canAfford ? "rgba(255,255,255,0.15)" : "#5aaa30",
              cursor: !canAfford || loading ? "not-allowed" : "pointer",
            }}>
            {loading ? "Placing order..." : <><ShoppingBag size={13} /> Purchase Dino</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DinoShopPage() {
  const { user } = useAuthStore();
  const [selected, setSelected]   = useState<DinoInfo | null>(null);
  const [orders, setOrders]       = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [filterDiet, setFilterDiet] = useState<string>("all");

  useEffect(() => {
    document.title = "Dino Shop | The Pit";
    api.get<Order[]>("/dino-shop/my-orders")
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, []);

  function handlePurchased(order: Order) {
    setOrders(prev => [order, ...prev]);
    setSelected(null);
  }

  const filtered = SHOP_DINOS.filter(d =>
    filterDiet === "all" || d.diet === filterDiet
  );

  return (
    <AppLayout>
      {/* Header */}
      <div className="relative mb-6 overflow-hidden flex items-center justify-between flex-wrap gap-4 px-7 py-5" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(90,170,48,0.08) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(90,170,48,0.14)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #5aaa30 0%, #7acc44 20%, rgba(90,170,48,0.12) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(90,170,48,0.38)",
        }} />
        <div>
          <p className="font-mono text-[0.62rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>
            // Spend Fossils
          </p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase"
            style={{ fontSize: "clamp(1.6rem, 3vw, 2.4rem)", color: "var(--text-1)" }}>
            Dino Shop
          </h1>
        </div>
        {user && (
          <div className="flex items-center gap-2 px-4 py-2 font-mono text-[0.72rem]" style={{
            background: "rgba(90,170,48,0.07)", border: "1px solid rgba(90,170,48,0.2)",
          }}>
            <FragmentIcon size={13} color="#5aaa30" />
            <span style={{ color: "#7ccc44", fontWeight: 700 }}>{user.fragments.toLocaleString()}</span>
            <span style={{ color: "rgba(90,170,48,0.4)", letterSpacing: "2px", fontSize: "0.58rem" }}>FOSSILS</span>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-[1fr_300px] gap-4 items-start">
        {/* Left — catalog */}
        <div>
          {/* Diet filter */}
          <div className="flex gap-1 mb-4 flex-wrap">
            {["all", "carnivore", "herbivore", "omnivore"].map(d => (
              <button key={d} onClick={() => setFilterDiet(d)}
                className="font-mono text-[0.6rem] tracking-[1.5px] uppercase px-3 py-1.5 transition-all"
                style={{
                  background: filterDiet === d ? "rgba(90,170,48,0.1)" : "rgba(255,255,255,0.02)",
                  border: `1px solid ${filterDiet === d ? "rgba(90,170,48,0.35)" : "rgba(255,255,255,0.07)"}`,
                  color: filterDiet === d ? "#5aaa30" : "rgba(255,255,255,0.3)",
                  cursor: "pointer",
                }}>
                {d === "all" ? "All" : d}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {filtered.map(dino => {
              const price = DINO_PRICES[dino.species];
              const canAfford = (user?.fragments ?? 0) >= price;
              return (
                <button key={dino.species}
                  onClick={() => setSelected(dino)}
                  className="text-left transition-all group"
                  style={{
                    padding: "16px",
                    background: "rgba(3,5,2,0.97)",
                    border: "1px solid rgba(255,255,255,0.07)",
                    cursor: "pointer",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(90,170,48,0.35)")}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)")}>
                  {/* Top row */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[0.52rem] tracking-[1px] uppercase px-1.5 py-0.5"
                        style={{
                          background: `${DIET_COLOR[dino.diet]}15`,
                          border: `1px solid ${DIET_COLOR[dino.diet]}40`,
                          color: DIET_COLOR[dino.diet],
                        }}>
                        {dino.diet === "carnivore" ? "Carn" : dino.diet === "herbivore" ? "Herb" : "Omni"}
                      </span>
                      <span className="font-mono text-[0.52rem] tracking-[1px] uppercase px-1.5 py-0.5"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.3)" }}>
                        {SIZE_LABEL[dino.size]}
                      </span>
                    </div>
                    <ChevronRight size={12} style={{ color: "rgba(90,170,48,0.3)" }}
                      className="group-hover:translate-x-0.5 transition-transform mt-0.5" />
                  </div>

                  <p className="font-heading text-[1.05rem] tracking-[2px] uppercase mb-1 leading-tight"
                    style={{ color: "rgba(255,255,255,0.9)" }}>
                    {dino.species}
                  </p>
                  <p className="font-mono text-[0.58rem] leading-relaxed mb-4"
                    style={{ color: "rgba(255,255,255,0.28)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {dino.description}
                  </p>

                  {/* Price */}
                  <div className="flex items-center justify-between pt-3"
                    style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                    <div className="flex items-center gap-1.5">
                      <FragmentIcon size={12} color={canAfford ? "#5aaa30" : "rgba(255,255,255,0.2)"} />
                      <span className="font-mono text-[0.82rem] font-bold"
                        style={{ color: canAfford ? "#5aaa30" : "rgba(255,255,255,0.3)" }}>
                        {price.toLocaleString()}
                      </span>
                    </div>
                    <span className="font-mono text-[0.52rem] tracking-[1.5px] uppercase"
                      style={{ color: "rgba(255,255,255,0.18)" }}>
                      75% growth
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right — my orders */}
        <div style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(3,5,2,0.97)", padding: "20px" }}>
          <p className="font-mono text-[0.55rem] tracking-[4px] uppercase mb-4" style={{ color: "rgba(90,170,48,0.5)" }}>
            My Orders
          </p>

          {loadingOrders ? (
            <div className="py-8 flex items-center justify-center">
              <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin"
                style={{ borderColor: "rgba(90,170,48,0.3)", borderTopColor: "transparent" }} />
            </div>
          ) : orders.length === 0 ? (
            <div className="py-8 text-center">
              <ShoppingBag size={20} style={{ color: "rgba(255,255,255,0.08)", margin: "0 auto 8px" }} />
              <p className="font-mono text-[0.6rem] tracking-[2px] uppercase opacity-30">No orders yet</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {orders.map(o => <OrderCard key={o.id} order={o} />)}
            </div>
          )}

          {/* Info card */}
          <div className="mt-4 pt-4 border-t border-white/5">
            <p className="font-mono text-[0.52rem] tracking-[3px] uppercase mb-2" style={{ color: "rgba(255,255,255,0.15)" }}>
              How it works
            </p>
            {[
              "All dinos spawn at 75% growth",
              "Up to 6 mutations per order",
              "Admins fulfill orders within 24h",
              "Refunds available if unfulfilled",
            ].map((s, i) => (
              <div key={i} className="flex items-start gap-2 mb-1.5">
                <ChevronRight size={9} className="mt-0.5 flex-shrink-0" style={{ color: "rgba(90,170,48,0.3)" }} />
                <p className="font-mono text-[0.57rem] leading-relaxed" style={{ color: "rgba(255,255,255,0.22)" }}>{s}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selected && (
        <PurchasePanel
          dino={selected}
          onClose={() => setSelected(null)}
          onPurchased={(order) => handlePurchased(order)}
        />
      )}
    </AppLayout>
  );
}
