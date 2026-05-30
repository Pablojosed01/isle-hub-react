import { useState, useEffect } from "react";
import { Archive, Zap, ShoppingCart, X, Check, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import { FragmentIcon } from "@/components/svg/DinoSVGs";
import { shopApi, type ShopItem, type ShopListing } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";

const RARITY_COLOR: Record<string, string> = {
  common: "#aaa", rare: "#00e5ff", legendary: "#ffd700",
};

function BoostPickerModal({
  item,
  listings,
  loadingListings,
  onConfirm,
  onClose,
}: {
  item: ShopItem;
  listings: ShopListing[];
  loadingListings: boolean;
  onConfirm: (listingId: string) => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/80" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md"
        style={{
          clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,20px 100%,0 calc(100% - 20px))",
          background: "#0d0d0d",
          border: "1px solid rgba(250,196,30,0.3)",
          boxShadow: "0 0 40px rgba(250,196,30,0.08)",
        }}>
        <button onClick={onClose} className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 z-10"><X size={16} /></button>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 flex items-center justify-center" style={{ background: "rgba(250,196,30,0.12)", border: "1px solid rgba(250,196,30,0.25)" }}>
              <Zap size={14} style={{ color: "#fac41e" }} />
            </div>
            <div>
              <h3 className="font-heading tracking-[2px] text-[1.1rem]" style={{ color: "#fac41e" }}>{item.name}</h3>
              <p className="font-mono text-[0.65rem] text-isle-text3">Choose a listing to boost</p>
            </div>
          </div>

          {loadingListings ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-14 animate-pulse" style={{ background: "rgba(255,255,255,0.03)" }} />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingCart size={24} className="mx-auto mb-3 opacity-20 text-isle-text3" />
              <p className="font-mono text-[0.75rem] tracking-[2px] uppercase text-isle-text3">No active listings</p>
              <p className="font-mono text-[0.65rem] text-isle-text3 opacity-50 mt-1">Create a marketplace listing first</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto mb-5" style={{ scrollbarWidth: "none" }}>
              {listings.map(l => {
                const rc = RARITY_COLOR[l.rarity] ?? "#aaa";
                const isSelected = selected === l.id;
                return (
                  <button key={l.id} onClick={() => setSelected(l.id)}
                    className="w-full flex items-center gap-3 p-3 text-left transition-all"
                    style={{
                      background: isSelected ? "rgba(250,196,30,0.08)" : "rgba(255,255,255,0.02)",
                      border: `1px solid ${isSelected ? "rgba(250,196,30,0.4)" : "rgba(255,255,255,0.07)"}`,
                    }}>
                    <div className="flex-1 min-w-0">
                      <p className="font-heading text-[0.9rem] tracking-[1px]" style={{ color: rc }}>
                        {l.species}
                      </p>
                      <p className="font-mono text-[0.62rem] text-isle-text3">
                        LVL {l.level} · <span style={{ color: rc }}>{l.rarity}</span>
                        {l.boosted && <span className="ml-2 text-yellow-400">⚡ Already boosted</span>}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <div className="flex items-center gap-1">
                        <FragmentIcon size={9} color={rc} />
                        <span className="font-mono text-[0.78rem] font-bold" style={{ color: rc }}>
                          {l.price.toLocaleString()}
                        </span>
                      </div>
                      {isSelected && <Check size={13} style={{ color: "#fac41e" }} />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {listings.length > 0 && (
            <div className="flex gap-3">
              <button onClick={onClose}
                className="flex-1 py-2.5 font-mono text-[0.76rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 hover:border-white/20 transition-colors">
                Cancel
              </button>
              <button
                onClick={() => selected && onConfirm(selected)}
                disabled={!selected}
                className="flex-1 py-2.5 font-mono text-[0.76rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: "#fac41e" }}>
                Boost Listing
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ConfirmPurchaseModal({
  item,
  onConfirm,
  onClose,
  buying,
  balance,
}: {
  item: ShopItem;
  onConfirm: () => void;
  onClose: () => void;
  buying: boolean;
  balance: number;
}) {
  const canAfford = balance >= item.price;
  const accentColor = item.category === "storage" ? "#5aaa30" : "#fac41e";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/80" onClick={!buying ? onClose : undefined} />
      <div className="relative z-10 w-full max-w-sm"
        style={{
          clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,20px 100%,0 calc(100% - 20px))",
          background: "#0d0d0d",
          border: `1px solid ${accentColor}40`,
          boxShadow: `0 0 40px ${accentColor}10`,
        }}>
        <div className="p-6">
          <h3 className="font-heading tracking-[2px] text-[1.2rem] mb-1" style={{ color: accentColor }}>{item.name}</h3>
          <p className="font-mono text-[0.72rem] text-isle-text3 mb-5">{item.description}</p>

          <div className="flex items-center justify-between py-4 mb-5"
            style={{ borderTop: "1px solid rgba(255,255,255,0.08)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            <div>
              <p className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3">Cost</p>
              {!canAfford && <p className="font-mono text-[0.6rem] text-red-400 mt-0.5">Insufficient Fossils</p>}
            </div>
            <div className="flex items-center gap-2">
              <FragmentIcon size={14} color={accentColor} />
              <span className="font-heading text-[1.3rem]" style={{ color: accentColor }}>{item.price.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={onClose} disabled={buying}
              className="flex-1 py-2.5 font-mono text-[0.76rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 hover:border-white/20 transition-colors disabled:opacity-40">
              Cancel
            </button>
            <button onClick={canAfford && !buying ? onConfirm : undefined}
              disabled={!canAfford || buying}
              className="flex-1 py-2.5 font-mono text-[0.76rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: accentColor }}>
              {buying ? "..." : "Confirm"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  const { user, updateProfile } = useAuthStore();

  const [items, setItems] = useState<ShopItem[]>([]);
  const [myListings, setMyListings] = useState<ShopListing[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [loadingListings, setLoadingListings] = useState(false);

  const [confirmItem, setConfirmItem] = useState<ShopItem | null>(null);
  const [boostPickerItem, setBoostPickerItem] = useState<ShopItem | null>(null);
  const [buying, setBuying] = useState(false);

  useEffect(() => { document.title = "Fossil Shop | The Pit"; }, []);

  useEffect(() => {
    shopApi.items()
      .then(setItems)
      .catch(() => toast.error("Failed to load shop."))
      .finally(() => setLoadingItems(false));
  }, []);

  function handleClickBuy(item: ShopItem) {
    if (item.category === "boost") {
      setLoadingListings(true);
      shopApi.myListings()
        .then(setMyListings)
        .catch(() => toast.error("Failed to load your listings."))
        .finally(() => setLoadingListings(false));
      setBoostPickerItem(item);
    } else {
      setConfirmItem(item);
    }
  }

  async function handlePurchase(item: ShopItem, listingId?: string) {
    setBuying(true);
    try {
      const res = await shopApi.purchase(item.id, listingId);
      updateProfile({ fragments: res.newBalance });
      toast.success(item.category === "storage"
        ? `+${item.value} storage slots added!`
        : "Listing boosted! It's now pinned to the top.");
      setConfirmItem(null);
      setBoostPickerItem(null);
    } catch (err: any) {
      const msg = err?.message;
      if (msg === "insufficient_fragments") toast.error("Not enough Fossils.");
      else if (msg === "invalid_listing")   toast.error("Invalid or expired listing.");
      else toast.error("Purchase failed. Please try again.");
    } finally {
      setBuying(false);
    }
  }

  const boostItems = items.filter(i => i.category === "boost");

  return (
    <AppLayout>
      {confirmItem && (
        <ConfirmPurchaseModal
          item={confirmItem}
          balance={user?.fragments ?? 0}
          buying={buying}
          onConfirm={() => handlePurchase(confirmItem)}
          onClose={() => !buying && setConfirmItem(null)}
        />
      )}
      {boostPickerItem && (
        <BoostPickerModal
          item={boostPickerItem}
          listings={myListings}
          loadingListings={loadingListings}
          onConfirm={(lid) => handlePurchase(boostPickerItem, lid)}
          onClose={() => !buying && setBoostPickerItem(null)}
        />
      )}

      {/* Header */}
      <div className="relative mb-8 overflow-hidden flex items-center justify-between flex-wrap gap-4 px-5 sm:px-7 py-5 sm:py-6"
        style={{
          clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
          background: "linear-gradient(125deg, rgba(90,170,48,0.1) 0%, rgba(6,9,4,0.92) 60%)",
          border: "1px solid rgba(90,170,48,0.18)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg, #5aaa30 0%, #7ccc44 20%, rgba(90,170,48,0.15) 60%, transparent 100%)", boxShadow: "0 0 14px rgba(90,170,48,0.45)" }} />
        <div>
          <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Spend Fossils</p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Fossil Shop</h1>
        </div>
        <div className="flex items-center gap-2 px-4 py-2.5"
          style={{ background: "rgba(90,170,48,0.08)", border: "1px solid rgba(90,170,48,0.2)", clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
          <FragmentIcon size={14} color="#7ccc44" />
          <span className="font-mono font-black text-[1.1rem]" style={{ color: "#7ccc44", textShadow: "0 0 12px rgba(90,170,48,0.6)" }}>
            {(user?.fragments ?? 0).toLocaleString()}
          </span>
          <span className="font-mono text-[0.58rem] tracking-[3px] uppercase ml-1" style={{ color: "rgba(90,170,48,0.5)" }}>Fossils</span>
        </div>
      </div>

      {loadingItems ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[1, 2].map(i => (
            <div key={i} className="h-52 animate-pulse" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }} />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Boost section */}
          {boostItems.length > 0 && (
            <section>
              <div className="flex items-center gap-3 mb-4">
                <Zap size={13} style={{ color: "#fac41e" }} />
                <p className="font-mono text-[0.65rem] tracking-[4px] uppercase" style={{ color: "rgba(255,255,255,0.3)" }}>// Listing Boosts</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {boostItems.map(item => (
                  <ShopItemCard key={item.id} item={item} balance={user?.fragments ?? 0} onBuy={handleClickBuy} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Info footer */}
      <div className="mt-10 p-5" style={{ background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.05)" }}>
        <p className="font-mono text-[0.65rem] tracking-[3px] uppercase text-isle-text3 mb-2">// How It Works</p>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { label: "Earn Fossils", desc: "Play on the server. Daily rewards, quests, and achievements grant Fossils." },
            { label: "Listing Boosts", desc: "Boosted listings are pinned to the top of the marketplace until they expire." },
            { label: "No Pay-to-Win", desc: "All shop items are cosmetic or quality-of-life upgrades only." },
          ].map(({ label, desc }) => (
            <div key={label} className="flex items-start gap-2">
              <ChevronRight size={10} className="text-isle-green mt-1 flex-shrink-0" />
              <div>
                <p className="font-mono text-[0.68rem] font-bold text-isle-text2 mb-0.5">{label}</p>
                <p className="font-mono text-[0.62rem] text-isle-text3 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}

function ShopItemCard({ item, balance, onBuy }: { item: ShopItem; balance: number; onBuy: (item: ShopItem) => void }) {
  const isStorage = item.category === "storage";
  const accent    = isStorage ? "#5aaa30" : "#fac41e";
  const canAfford = balance >= item.price;
  const Icon      = isStorage ? Archive : Zap;

  return (
    <div className={cn(
      "relative overflow-hidden flex flex-col p-5 transition-all duration-300",
      canAfford ? "hover:-translate-y-0.5" : "opacity-60",
    )} style={{
      clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)",
      background: `linear-gradient(135deg, ${accent}08 0%, rgba(6,9,4,0.9) 60%)`,
      border: `1px solid ${accent}30`,
      boxShadow: canAfford ? `0 0 24px ${accent}08` : "none",
    }}>
      {item.badge && (
        <div className="absolute top-3 right-3 px-2 py-0.5 font-mono text-[0.54rem] tracking-[2px] uppercase"
          style={{ background: `${accent}20`, border: `1px solid ${accent}40`, color: accent }}>
          {item.badge}
        </div>
      )}
      <div className="absolute top-0 left-0 right-0 h-[2px]"
        style={{ background: `linear-gradient(90deg, ${accent} 0%, ${accent}30 50%, transparent 100%)` }} />

      <div className="w-9 h-9 flex items-center justify-center mb-4 flex-shrink-0"
        style={{ background: `${accent}12`, border: `1px solid ${accent}25` }}>
        <Icon size={16} style={{ color: accent }} />
      </div>

      <h3 className="font-heading text-[1.05rem] tracking-[1.5px] mb-1" style={{ color: accent }}>{item.name}</h3>
      <p className="font-mono text-[0.68rem] text-isle-text3 leading-relaxed mb-5 flex-1">{item.description}</p>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <FragmentIcon size={11} color={accent} />
          <span className="font-heading text-[1.15rem] font-bold" style={{ color: accent }}>{item.price.toLocaleString()}</span>
        </div>
        <button
          onClick={() => onBuy(item)}
          disabled={!canAfford}
          className="flex items-center gap-2 px-4 py-2 font-mono text-[0.72rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110 disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ background: accent, clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,6px 100%,0 calc(100% - 6px))" }}>
          {canAfford ? "Buy" : "Need more"}
        </button>
      </div>
    </div>
  );
}
