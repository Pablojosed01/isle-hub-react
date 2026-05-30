import { useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { SPECIES_SILHOUETTE } from "@/components/svg/SpeciesSilhouettes";
import { marketplaceApi, type Listing, type Rarity } from "@/lib/api";
import { cn } from "@/lib/utils";

const RARITY_STYLE: Record<Rarity, { label: string; color: string; bg: string; border: string; glow: string }> = {
  common:    { label: "Common",    color: "#888888", bg: "rgba(136,136,136,0.08)", border: "rgba(136,136,136,0.22)", glow: "" },
  rare:      { label: "Rare",      color: "#00e5ff", bg: "rgba(0,229,255,0.08)",   border: "rgba(0,229,255,0.28)",   glow: "0 0 40px rgba(0,229,255,0.14)" },
  legendary: { label: "Legendary", color: "#ffd700", bg: "rgba(255,215,0,0.08)",   border: "rgba(255,215,0,0.28)",   glow: "0 0 40px rgba(255,215,0,0.18)" },
};

function formatPrice(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : String(n);
}

function DinoCard({ listing, delay }: { listing: Listing; delay: number }) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const { ref: revealRef, visible } = useScrollReveal<HTMLDivElement>();
  const rs = RARITY_STYLE[listing.rarity];
  const isLegend = listing.rarity === "legendary";
  const isRare   = listing.rarity === "rare";
  const Silhouette = SPECIES_SILHOUETTE[listing.species as keyof typeof SPECIES_SILHOUETTE];

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(700px) rotateX(${-y * 9}deg) rotateY(${x * 9}deg) translateZ(10px)`;
  }

  function onLeave() {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = "perspective(700px) rotateX(0deg) rotateY(0deg) translateZ(0)";
  }

  return (
    <div
      ref={revealRef}
      className={cn("flex-shrink-0 reveal-hidden", visible && "reveal-visible")}
      style={{ width: 200, transitionDelay: `${delay}ms` }}
    >
      <div
        ref={cardRef}
        onMouseMove={onMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => { onLeave(); setHovered(false); }}
        className="relative overflow-hidden flex flex-col select-none"
        style={{
          transition: "transform 0.14s ease, box-shadow 0.3s ease",
          transformStyle: "preserve-3d",
          clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)",
          background: `linear-gradient(160deg, ${rs.bg} 0%, rgba(8,8,8,0.98) 65%)`,
          border: `1px solid ${hovered ? rs.border : rs.border.replace("0.28", "0.14").replace("0.22","0.10")}`,
          boxShadow: hovered ? rs.glow || `0 12px 40px rgba(0,0,0,0.7)` : "0 4px 20px rgba(0,0,0,0.6)",
        }}
      >
        {/* Top accent */}
        <div className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none"
          style={{ background: `linear-gradient(90deg,${rs.color}00,${rs.color},${rs.color}00)`, opacity: hovered ? 1 : 0.35, boxShadow: hovered ? `0 0 10px ${rs.color}` : "none", transition: "opacity 0.3s,box-shadow 0.3s" }} />

        {/* Legendary shimmer */}
        {isLegend && (
          <div className="absolute inset-0 z-[1] pointer-events-none"
            style={{ background: "linear-gradient(125deg,rgba(255,215,0,0.07) 0%,rgba(212,82,10,0.04) 30%,rgba(0,229,255,0.07) 55%,rgba(255,107,0,0.04) 80%,rgba(255,215,0,0.07) 100%)", backgroundSize: "200% 200%", animation: "shimmer-holo 3s linear infinite" }} />
        )}

        {/* Silhouette */}
        <div className="relative flex items-end justify-center overflow-hidden"
          style={{ height: 150, background: isLegend ? "linear-gradient(160deg,rgba(255,215,0,0.07) 0%,rgba(8,8,8,0.95) 70%)" : isRare ? "linear-gradient(160deg,rgba(0,229,255,0.05) 0%,rgba(8,8,8,0.95) 70%)" : "rgba(10,10,10,0.95)" }}>
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3/4 h-5 blur-lg transition-opacity duration-300"
            style={{ background: `radial-gradient(ellipse,${rs.color}30 0%,transparent 70%)`, opacity: hovered ? 1 : 0.5 }} />
          {Silhouette ? (
            <div className="relative z-[2] w-full h-full px-3 py-3 flex items-end justify-center transition-all duration-350"
              style={{ filter: hovered ? `drop-shadow(0 0 10px ${rs.color}) brightness(1.3)` : `drop-shadow(0 0 4px ${rs.color}50) brightness(${isLegend ? 0.95 : isRare ? 0.85 : 0.65})`, transform: hovered ? "scale(1.06) translateY(-3px)" : "scale(1) translateY(0)" }}>
              <Silhouette fill={rs.color} opacity={isLegend ? 0.95 : isRare ? 0.85 : 0.6} className="w-full h-full" />
            </div>
          ) : (
            <div className="w-16 h-16 mb-4 rounded-full opacity-20" style={{ background: rs.color }} />
          )}
          <span className="absolute top-2 right-2 font-mono text-[0.62rem] tracking-[1.5px] uppercase px-1.5 py-0.5 z-[3]"
            style={{ background: rs.bg, border: `1px solid ${rs.border}`, color: rs.color }}>
            {rs.label}
          </span>
        </div>

        {/* Body */}
        <div className="relative z-[2] px-3.5 py-3 flex flex-col gap-2">
          <h4 className="font-heading text-[1.1rem] tracking-[2px] leading-none transition-colors duration-200"
            style={{ color: hovered ? rs.color : "var(--text-1)" }}>
            {listing.species}
          </h4>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[0.58rem] tracking-[1px] text-isle-text3 uppercase">Lvl {listing.level}</span>
            <span className="font-mono text-[0.72rem] font-bold" style={{ color: "#d4520a" }}>{formatPrice(listing.price)} <span className="text-[0.55rem] opacity-60">frags</span></span>
          </div>
          <div className="flex items-center justify-between pt-2" style={{ borderTop: `1px solid ${rs.color}12` }}>
            <span className="font-mono text-[0.57rem] tracking-[1px] text-isle-text3 truncate max-w-[80px]">{listing.seller}</span>
            <Link to="/marketplace"
              className="font-mono text-[0.65rem] tracking-[1.5px] uppercase px-2 py-1 transition-all duration-200 hover:brightness-125"
              style={{ background: rs.bg, border: `1px solid ${rs.border}`, color: rs.color }}>
              View
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyCard({ delay }: { delay: number }) {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={cn("flex-shrink-0 reveal-hidden", visible && "reveal-visible")} style={{ width: 200, transitionDelay: `${delay}ms` }}>
      <div className="h-full flex flex-col items-center justify-center gap-3 px-6 py-14 opacity-30"
        style={{ border: "1px dashed rgba(255,255,255,0.08)", clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)", minHeight: 260 }}>
        <div className="w-12 h-12 rounded-full" style={{ background: "rgba(255,255,255,0.04)" }} />
        <span className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 text-center">No listings yet</span>
      </div>
    </div>
  );
}

export default function MarketplaceTeaser() {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    marketplaceApi.listings()
      .then(data => setListings(data.slice(0, 6)))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, []);

  const cards = listings ?? [];

  return (
    <section id="market" className="relative py-16 sm:py-28 px-4 sm:px-8 overflow-hidden jungle-top jungle-glow-bottom">
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse 60% 50% at 50% 0%,rgba(212,82,10,0.04) 0%,transparent 60%),linear-gradient(180deg,rgba(6,6,6,1) 0%,rgba(10,10,10,1) 100%)" }} />
      <div className="absolute inset-0 pointer-events-none"
        style={{ opacity: 0.015, backgroundImage: "radial-gradient(rgba(212,82,10,0.6) 1px,transparent 1px)", backgroundSize: "56px 56px" }} />

      <div className="max-w-screen-xl mx-auto relative z-10">
        <div ref={ref} className={cn("reveal-hidden mb-8 sm:mb-12", visible && "reveal-visible")}>
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-10" style={{ background: "#d4520a", boxShadow: "0 0 6px #d4520a" }} />
            <span className="font-mono text-[0.65rem] tracking-[5px] uppercase text-isle-green">// Marketplace</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-8 mb-4">
            <h2 className="font-heading leading-[0.88] tracking-[2px] uppercase" style={{ fontSize: "clamp(2.8rem, 6vw, 5rem)" }}>
              Buy, Sell,<br /><span style={{ color: "#d4520a" }}>Trade Species</span>
            </h2>
            {!loading && listings !== null && (
              <p className="font-mono text-[0.72rem] text-isle-text3 pb-1">
                <span style={{ color: "#d4520a" }}>{listings.length === 6 ? "6+" : listings.length}</span> active listing{listings.length !== 1 ? "s" : ""} right now
              </p>
            )}
          </div>
          <p className="font-mono text-[0.85rem] text-isle-text3 leading-relaxed max-w-sm">
            Player-listed dinosaurs across all rarity tiers. Real listings, live prices.
          </p>
        </div>

        {/* Cards */}
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <Loader2 size={24} className="animate-spin" style={{ color: "#d4520a" }} />
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4"
            style={{ scrollbarWidth: "thin", scrollbarColor: "#d4520a #0a0a0a", perspective: "1200px" }}>
            {cards.length > 0
              ? cards.map((l, i) => <DinoCard key={l.id} listing={l} delay={i * 70} />)
              : [0,1,2].map(i => <EmptyCard key={i} delay={i * 70} />)
            }
            <div className="flex-shrink-0 flex items-center justify-center" style={{ width: 200 }}>
              <Link to="/marketplace"
                className="flex flex-col items-center gap-3 px-8 py-12 text-center transition-all duration-300 hover:border-isle-green/30 group"
                style={{ clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)", border: "1px dashed rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.02)", height: "100%", minHeight: 260 }}>
                <ArrowRight size={22} className="text-isle-text3 group-hover:text-isle-green transition-colors duration-300" style={{ transform: "rotate(-45deg)" }} />
                <span className="font-mono text-[0.75rem] tracking-[2px] uppercase text-isle-text3 group-hover:text-isle-green transition-colors duration-300">Browse All</span>
              </Link>
            </div>
          </div>
        )}

        <div className="mt-10 flex items-center justify-center">
          <Link to="/marketplace"
            className="inline-flex items-center gap-2.5 px-8 py-3.5 font-mono text-[0.88rem] tracking-[3px] uppercase font-bold text-black transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110"
            style={{ background: "linear-gradient(135deg,#d4520a,#e87a28)", clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))", boxShadow: "0 0 16px rgba(212,82,10,0.55),0 0 40px rgba(212,82,10,0.2)" }}>
            <ArrowRight size={14} />
            Browse Full Marketplace
          </Link>
        </div>
      </div>
    </section>
  );
}
