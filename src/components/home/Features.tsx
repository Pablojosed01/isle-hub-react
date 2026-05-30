import { Gem, ShoppingBag, MapPin, Archive, Users, Crown, ArrowRight, Check } from "lucide-react";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    icon: Gem,
    num: "01",
    name: "Fossils Economy",
    desc: "Earn Fossils every hour you survive on the island. Trade them for rare dinosaurs, exclusive skins, and premium perks in our fully player-driven economy.",
    tag: "Live",
    tagColor: "#d4520a",
    glow: "rgba(212,82,10,0.4)",
    wide: true as const,
    perks: [
      "Claim your daily Fossil bonus every 24h",
      "Streak bonuses for consecutive daily claims",
      "Transfer Fossils directly to other players",
      "Patreon tiers boost your daily earnings",
    ],
  },
  {
    icon: ShoppingBag,
    num: "02",
    name: "Dino Marketplace",
    desc: "Buy, sell, and trade dinosaurs directly with other players. Rare finds, legendary lineages — all in one place.",
    tag: "Live",
    tagColor: "#d4520a",
    glow: "rgba(212,82,10,0.4)",
  },
  {
    icon: MapPin,
    num: "03",
    name: "Live Tracker",
    desc: "Real-time map with heatmap overlays, species filters, and click-to-inspect for any active player.",
    tag: "Beta",
    tagColor: "#00e5ff",
    glow: "rgba(0,229,255,0.4)",
  },
  {
    icon: Archive,
    num: "04",
    name: "Dino Storage",
    desc: "Store your prized dinosaurs safely between sessions. Premium vault slots for Patrons.",
    tag: "Live",
    tagColor: "#d4520a",
    glow: "rgba(212,82,10,0.4)",
  },
  {
    icon: Users,
    num: "05",
    name: "Friends & Packs",
    desc: "Add friends, send and accept requests, and build your pack. Track who's online in your network.",
    tag: "Live",
    tagColor: "#d4520a",
    glow: "rgba(212,82,10,0.4)",
  },
  {
    icon: Crown,
    num: "06",
    name: "Patreon Perks",
    desc: "Fossil bonuses, extra storage, and custom badges across four exclusive tiers.",
    tag: "Exclusive",
    tagColor: "#ffd700",
    glow: "rgba(255,215,0,0.4)",
  },
] as const;

type FeatureItem = (typeof FEATURES)[number];

function BigFeature({ feature }: { feature: FeatureItem & { perks: readonly string[] } }) {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();
  const Icon = feature.icon;

  return (
    <div ref={ref} className={cn("reveal-hidden flex-1 flex flex-col", visible && "reveal-visible")}>
      <div
        className="group relative overflow-hidden flex flex-col flex-1"
        style={{
          background: "linear-gradient(148deg, rgba(20,13,6,0.99) 0%, rgba(7,5,2,1) 100%)",
          border: "1px solid rgba(212,82,10,0.14)",
        }}
      >
        {/* Corner atmosphere */}
        <div className="absolute top-0 left-0 w-52 h-52 pointer-events-none"
          style={{ background: "radial-gradient(circle at 0% 0%, rgba(212,82,10,0.09) 0%, transparent 65%)" }} />
        <div className="absolute bottom-0 right-0 w-40 h-40 pointer-events-none"
          style={{ background: "radial-gradient(circle at 100% 100%, rgba(212,82,10,0.04) 0%, transparent 65%)" }} />

        {/* Top accent line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none"
          style={{
            background: "linear-gradient(90deg, #d4520a 0%, #e87a28 25%, rgba(212,82,10,0.1) 60%, transparent 100%)",
            boxShadow: "0 0 14px rgba(212,82,10,0.55)",
          }} />

        {/* Left accent stripe (hover) */}
        <div className="absolute left-0 top-0 bottom-0 w-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
          style={{ background: "linear-gradient(180deg, #d4520a 0%, rgba(212,82,10,0.2) 70%, transparent 100%)" }} />

        {/* Background number watermark */}
        <div className="absolute bottom-0 right-0 pointer-events-none select-none overflow-hidden leading-none">
          <span className="font-heading block"
            style={{ fontSize: "11rem", color: "rgba(212,82,10,0.032)", letterSpacing: "-4px", transform: "translateX(12px) translateY(18px)" }}>
            {feature.num}
          </span>
        </div>

        <div className="relative z-10 p-6 sm:p-8 flex flex-col flex-1">
          {/* Icon + meta */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 flex items-center justify-center flex-shrink-0 transition-all duration-400 group-hover:scale-105"
                style={{
                  background: "rgba(212,82,10,0.09)",
                  border: "1px solid rgba(212,82,10,0.28)",
                  clipPath: "polygon(50% 0%,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)",
                  boxShadow: "0 0 20px rgba(212,82,10,0.1)",
                  transition: "box-shadow 0.4s, transform 0.4s",
                }}
              >
                <Icon size={20} style={{ color: "#d4520a", filter: "drop-shadow(0 0 6px rgba(212,82,10,0.65))" }} />
              </div>
              <div>
                <span className="font-mono text-[0.55rem] tracking-[4px] uppercase text-isle-text3 block leading-none mb-1">// feature</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-1 h-1 rounded-full" style={{ background: "#d4520a", boxShadow: "0 0 4px #d4520a", animation: "pulse-dot 1.6s ease-in-out infinite" }} />
                  <span className="font-mono text-[0.6rem] tracking-[2.5px] uppercase" style={{ color: "rgba(212,82,10,0.65)" }}>{feature.tag}</span>
                </div>
              </div>
            </div>
            <span className="font-mono text-[0.55rem] tracking-[3px] text-isle-text3 opacity-40">{feature.num}</span>
          </div>

          {/* Title */}
          <h3 className="font-heading tracking-[2px] leading-[0.9] mb-3"
            style={{ fontSize: "clamp(1.9rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>
            {feature.name}
          </h3>

          {/* Description */}
          <p className="font-mono text-[0.79rem] leading-relaxed text-isle-text3 mb-6">
            {feature.desc}
          </p>

          {/* Perks list — real feature bullets */}
          <ul className="flex flex-col gap-2.5 mt-auto mb-6">
            {feature.perks.map(perk => (
              <li key={perk} className="flex items-start gap-2.5">
                <div
                  className="flex-shrink-0 flex items-center justify-center mt-0.5"
                  style={{ width: 14, height: 14, background: "rgba(212,82,10,0.1)", border: "1px solid rgba(212,82,10,0.3)" }}
                >
                  <Check size={8} style={{ color: "#d4520a" }} />
                </div>
                <span className="font-mono text-[0.73rem] leading-snug text-isle-text2">{perk}</span>
              </li>
            ))}
          </ul>

          {/* Bottom status */}
          <div className="flex items-center gap-2 pt-4" style={{ borderTop: "1px solid rgba(212,82,10,0.07)" }}>
            <div className="w-1.5 h-1.5 flex-shrink-0" style={{ background: "#d4520a", boxShadow: "0 0 5px #d4520a" }} />
            <span className="font-mono text-[0.62rem] tracking-[3px] uppercase flex-1" style={{ color: "#d4520a" }}>{feature.tag}</span>
            <ArrowRight size={11} style={{ color: "rgba(212,82,10,0.35)" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function SmallFeature({ feature, delay }: { feature: FeatureItem; delay: number }) {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();
  const Icon = feature.icon;

  return (
    <div
      ref={ref}
      className={cn("reveal-hidden group relative overflow-hidden flex-1", visible && "reveal-visible")}
      style={{
        transitionDelay: `${delay}ms`,
        background: "rgba(11,8,4,0.99)",
        border: "1px solid rgba(255,255,255,0.04)",
        borderLeft: `2px solid ${feature.tagColor}`,
      }}
    >
      {/* Hover: left wash */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        style={{ background: `linear-gradient(90deg, ${feature.tagColor}0a 0%, transparent 50%)` }} />

      {/* Hover: top sweep */}
      <div className="absolute top-0 left-0 right-0 h-px scale-x-0 group-hover:scale-x-100 transition-transform duration-400 origin-left pointer-events-none"
        style={{ background: `linear-gradient(90deg, ${feature.tagColor}dd, transparent)` }} />

      {/* Background number */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none select-none leading-none">
        <span className="font-heading block" style={{ fontSize: "3.2rem", color: "rgba(255,255,255,0.018)", letterSpacing: "-2px" }}>
          {feature.num}
        </span>
      </div>

      <div className="relative z-10 px-4 sm:px-5 py-5 flex items-center gap-4">
        {/* Icon */}
        <div
          className="flex-shrink-0 w-11 h-11 flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
          style={{ background: `${feature.tagColor}0b`, border: `1px solid ${feature.tagColor}22` }}
        >
          <Icon size={17} style={{ color: feature.tagColor, filter: `drop-shadow(0 0 4px ${feature.tagColor}70)` }} />
        </div>

        {/* Text */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <h3 className="font-heading text-[1.05rem] tracking-[2px] leading-none" style={{ color: "var(--text-1)" }}>
              {feature.name}
            </h3>
            <span
              className="font-mono text-[0.5rem] tracking-[2px] uppercase px-1.5 py-[3px] leading-none flex-shrink-0"
              style={{ color: feature.tagColor, background: `${feature.tagColor}10`, border: `1px solid ${feature.tagColor}28` }}
            >
              {feature.tag}
            </span>
          </div>
          <p className="font-mono text-[0.7rem] leading-relaxed text-isle-text3 line-clamp-2">{feature.desc}</p>
        </div>
      </div>
    </div>
  );
}

export default function Features() {
  const { ref: headerRef, visible: headerVisible } = useScrollReveal<HTMLDivElement>();
  const [big, ...rest] = FEATURES;

  return (
    <section id="features" className="relative py-16 sm:py-28 px-4 sm:px-8 overflow-hidden jungle-top jungle-glow-bottom">
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "linear-gradient(180deg, rgba(6,6,6,1) 0%, rgba(10,10,10,1) 100%)" }} />
      <div className="absolute left-0 top-0 bottom-0 w-1/2 pointer-events-none"
        style={{ background: "radial-gradient(ellipse 80% 70% at 0% 55%, rgba(212,82,10,0.045) 0%, transparent 70%)" }} />
      <div className="absolute inset-0 pointer-events-none"
        style={{ opacity: 0.012, backgroundImage: "radial-gradient(rgba(212,82,10,0.9) 1px, transparent 1px)", backgroundSize: "38px 38px" }} />
      <div className="absolute inset-0 pointer-events-none"
        style={{ opacity: 0.016, backgroundImage: "repeating-linear-gradient(45deg, rgba(212,82,10,0.5) 0px, rgba(212,82,10,0.5) 1px, transparent 1px, transparent 58px)" }} />
      <div className="absolute top-4 right-0 pointer-events-none select-none overflow-hidden leading-none">
        <span className="font-heading block"
          style={{ fontSize: "clamp(6rem, 13vw, 13rem)", color: "rgba(212,82,10,0.022)", letterSpacing: "-3px", transform: "translateX(30px)" }}>
          EVOLVE
        </span>
      </div>

      <div className="max-w-screen-xl mx-auto relative z-10">
        <div className="grid lg:grid-cols-[2fr_3fr] gap-4 lg:gap-6 items-stretch">

          {/* LEFT: header + big feature */}
          <div className="flex flex-col gap-5">
            <div ref={headerRef} className={cn("reveal-hidden", headerVisible && "reveal-visible")}>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-px w-10" style={{ background: "#d4520a", boxShadow: "0 0 8px #d4520a" }} />
                <span className="font-mono text-[0.65rem] tracking-[5px] uppercase text-isle-green">// What We Offer</span>
                <div className="h-px flex-1 max-w-[70px]" style={{ background: "linear-gradient(90deg, rgba(212,82,10,0.3), transparent)" }} />
              </div>
              <h2 className="font-heading leading-[0.88] tracking-[2px] uppercase"
                style={{ fontSize: "clamp(3rem, 5vw, 5.5rem)" }}>
                Dominate.<br />
                <span style={{ color: "#d4520a" }}>Evolve.</span><br />
                Rule.
              </h2>
            </div>

            <BigFeature feature={big as FeatureItem & { perks: readonly string[] }} />
          </div>

          {/* RIGHT: 5 small feature cards */}
          <div className="flex flex-col gap-3">
            {rest.map((f, i) => (
              <SmallFeature key={f.num} feature={f} delay={i * 65} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
