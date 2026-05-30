import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Zap, Star, Gem } from "lucide-react";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { TierIcon } from "@/components/svg/DinoSVGs";
import { cn } from "@/lib/utils";

const TIERS = [
  {
    id: "lone_survivor" as const,
    name: "Lone Survivor",
    subtitle: "$10 / month",
    price: "$10",
    period: "/ mo",
    color: "#4ade80",
    glow: "rgba(74,222,128,0.45)",
    shimmer: "rgba(74,222,128,0.18)",
    bg: "rgba(74,222,128,0.042)",
    perks: [
      "5,000 Fossils every month",
      "Lone Survivor profile badge",
      "Lone Survivor Discord role",
      "Patreon-only Discord chat",
      "5 extra dino parking spaces",
      "Fast travel — 15,000 Fossils per trip",
    ],
  },
  {
    id: "pack_hunter" as const,
    name: "Pack Hunter",
    subtitle: "$20 / month",
    price: "$20",
    period: "/ mo",
    color: "#fb923c",
    glow: "rgba(251,146,60,0.45)",
    shimmer: "rgba(251,146,60,0.18)",
    bg: "rgba(251,146,60,0.042)",
    perks: [
      "10,000 Fossils every month",
      "Pack Hunter profile badge",
      "Fast travel — 10,000 Fossils per trip",
      "Pack Hunter Discord role",
      "Patreon-only Discord chat",
      "10 extra dino parking spaces",
      "Skin Creator access",
    ],
  },
  {
    id: "alpha" as const,
    name: "Alpha",
    subtitle: "$40 / month",
    price: "$40",
    period: "/ mo",
    color: "#f43f5e",
    glow: "rgba(244,63,94,0.52)",
    shimmer: "rgba(244,63,94,0.22)",
    bg: "rgba(244,63,94,0.055)",
    popular: true,
    perks: [
      "20,000 Fossils every month",
      "Alpha profile badge",
      "Fast travel — 5,000 Fossils per trip",
      "Alpha Discord role",
      "Patreon-only Discord chat",
      "20 extra dino parking spaces",
      "Skin Creator access",
      "Priority support from staff",
    ],
  },
  {
    id: "one_above_all" as const,
    name: "One Above All",
    subtitle: "$60 / month",
    price: "$60",
    period: "/ mo",
    color: "#ffd700",
    glow: "rgba(255,215,0,0.45)",
    shimmer: "rgba(255,215,0,0.18)",
    bg: "rgba(255,215,0,0.038)",
    perks: [
      "40,000 Fossils every month",
      "One Above All profile badge",
      "Free fast travel to all destinations",
      "One Above All Discord role",
      "Patreon-only Discord chat",
      "Unlimited dino parking spaces",
      "Skin Creator + exclusive Glitched skins",
      "Priority support from staff",
      "Bypass dino count limit",
      "Name highlighted in chat",
    ],
  },
];

function TierCard({ tier, delay }: { tier: typeof TIERS[number]; delay: number }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const { ref: revealRef, visible } = useScrollReveal<HTMLDivElement>();
  const isGold = tier.id === "alpha";

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${-y * 11}deg) rotateY(${x * 11}deg) translateZ(14px) scale(1.02)`;
    if (sheenRef.current) {
      sheenRef.current.style.background = `radial-gradient(circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, ${tier.shimmer} 0%, transparent 62%)`;
    }
  }

  function onLeave() {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0) scale(1)";
    if (sheenRef.current) sheenRef.current.style.background = "transparent";
  }

  return (
    <div
      ref={revealRef}
      className={cn("reveal-hidden flex flex-col", visible && "reveal-visible")}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <div
        ref={cardRef}
        onMouseMove={onMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => { onLeave(); setHovered(false); }}
        className="relative flex flex-col flex-1 select-none"
        style={{
          transition: "transform 0.12s ease, box-shadow 0.35s ease",
          clipPath: "polygon(0 0,calc(100% - 22px) 0,100% 22px,100% 100%,22px 100%,0 calc(100% - 22px))",
          background: `linear-gradient(148deg, ${tier.bg} 0%, rgba(7,7,7,0.98) 60%)`,
          border: `1px solid ${(hovered || isGold) ? `${tier.color}55` : `${tier.color}1e`}`,
          boxShadow: (hovered || isGold)
            ? `0 0 0 1px ${tier.color}10, 0 16px 60px ${tier.glow}, 0 0 100px ${tier.color}07`
            : `0 6px 30px rgba(0,0,0,0.7)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Mouse sheen */}
        <div ref={sheenRef} className="absolute inset-0 pointer-events-none z-[1] transition-all duration-100" style={{ clipPath: "inherit" }} />

        {/* Top accent line */}
        <div
          className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none z-[2]"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${tier.color} 22%, ${tier.color} 78%, transparent 100%)`,
            opacity: (hovered || isGold) ? 1 : 0.42,
            boxShadow: (hovered || isGold) ? `0 0 14px ${tier.color}, 0 0 26px ${tier.color}55` : "none",
            transition: "opacity 0.3s, box-shadow 0.3s",
          }}
        />

        {/* Bottom chamfer accent */}
        <div
          className="absolute bottom-0 right-0 pointer-events-none z-[2]"
          style={{
            width: 22, height: 22,
            background: `linear-gradient(135deg, transparent 50%, ${tier.color}20 50%)`,
          }}
        />

        {/* Apex badge for gold */}
        {isGold && (
          <div
            className="absolute top-4 right-4 z-[3] flex items-center gap-1.5 px-3 py-1 font-mono text-[0.58rem] tracking-[3px] uppercase"
            style={{
              background: `${tier.color}1a`,
              border: `1px solid ${tier.color}55`,
              color: tier.color,
              clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,6px 100%,0 calc(100% - 6px))",
            }}
          >
            <Star size={7} fill="currentColor" /> Apex Tier
          </div>
        )}

        <div className="relative z-[2] p-5 sm:p-7 flex-1 flex flex-col">
          {/* Icon + header */}
          <div className="flex items-start gap-4 mb-7">
            <div
              className="flex-shrink-0 w-[52px] h-[52px] flex items-center justify-center"
              style={{
                background: `${tier.color}0e`,
                border: `1px solid ${tier.color}35`,
                clipPath: "polygon(50% 0%,95% 25%,95% 75%,50% 100%,5% 75%,5% 25%)",
                boxShadow: (hovered || isGold) ? `0 0 22px ${tier.glow}` : "none",
                transition: "box-shadow 0.3s",
              }}
            >
              <TierIcon tier={tier.id} size={26} />
            </div>
            <div>
              <p className="font-mono text-[0.58rem] tracking-[3px] uppercase mb-1" style={{ color: `${tier.color}70` }}>
                {tier.subtitle}
              </p>
              <h3
                className="font-heading text-[1.65rem] tracking-[4px] leading-none"
                style={{
                  color: tier.color,
                  textShadow: (hovered || isGold) ? `0 0 20px ${tier.glow}` : "none",
                  transition: "text-shadow 0.3s",
                }}
              >
                {tier.name}
              </h3>
            </div>
          </div>

          {/* Price */}
          <div
            className="flex items-baseline gap-2 mb-6 pb-5"
            style={{ borderBottom: `1px solid ${tier.color}18` }}
          >
            <span className="font-heading leading-none" style={{ fontSize: "2.7rem", color: tier.color }}>
              {tier.price}
            </span>
            <span className="font-mono text-[0.69rem] text-isle-text3">{tier.period}</span>
          </div>

          {/* Perks */}
          <ul className="flex flex-col gap-2.5 flex-1 mb-7">
            {tier.perks.map(perk => (
              <li key={perk} className="flex items-start gap-2.5">
                <div
                  className="flex-shrink-0 flex items-center justify-center mt-0.5"
                  style={{
                    width: 15, height: 15,
                    background: `${tier.color}10`,
                    border: `1px solid ${tier.color}30`,
                  }}
                >
                  <Check size={8} style={{ color: tier.color }} />
                </div>
                <span className="font-mono text-[0.78rem] leading-snug text-isle-text2">{perk}</span>
              </li>
            ))}
          </ul>

          {/* CTA */}
          <Link
            to="/patreon"
            className="flex items-center justify-center gap-2 py-3.5 font-mono text-[0.78rem] tracking-[2.5px] uppercase font-bold transition-all duration-200 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0"
            style={isGold ? {
              background: `linear-gradient(135deg, ${tier.color} 0%, ${tier.color}cc 100%)`,
              color: "#000",
              clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
              boxShadow: `0 4px 22px ${tier.glow}`,
            } : {
              background: `${tier.color}0e`,
              border: `1px solid ${tier.color}3a`,
              color: tier.color,
              clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
            }}
          >
            <Zap size={11} />
            {isGold ? "Pledge Now" : "Get Started"}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PatreonTiers() {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();

  return (
    <section id="patreon" className="relative py-16 sm:py-28 px-4 sm:px-8 overflow-hidden">
      {/* Atmosphere: banner image */}
      <img
        src="/banner-dino.png"
        alt=""
        aria-hidden
        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
        style={{ opacity: 0.055, filter: "blur(4px) saturate(0.45)", objectPosition: "center 30%" }}
      />

      {/* Dark overlay with gold spotlight at top */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(ellipse 65% 45% at 50% -5%, rgba(255,215,0,0.07) 0%, transparent 65%),
            radial-gradient(ellipse 100% 50% at 50% 110%, rgba(0,0,0,0.55) 0%, transparent 80%),
            linear-gradient(180deg, rgba(5,5,5,0.97) 0%, rgba(9,9,9,0.93) 50%, rgba(5,5,5,0.98) 100%)
          `,
        }}
      />


      <div className="max-w-screen-xl mx-auto relative z-10">

        {/* Section header */}
        <div
          ref={ref}
          className={cn("reveal-hidden mb-8 sm:mb-16", visible && "reveal-visible")}
        >
          <div className="flex items-center gap-3 mb-5">
            <Gem size={14} style={{ color: "rgba(255,215,0,0.6)" }} />
            <span className="font-mono text-[0.72rem] tracking-[4px] uppercase" style={{ color: "rgba(255,215,0,0.6)" }}>
              Support the Server
            </span>
            <div className="flex-1 h-px max-w-[120px]" style={{ background: "linear-gradient(90deg, rgba(255,215,0,0.3), transparent)" }} />
          </div>
          <h2
            className="font-heading leading-[0.88] tracking-[2px] uppercase mb-5"
            style={{ fontSize: "clamp(3rem, 7vw, 6rem)" }}
          >
            Ascend to<br />
            <span style={{ color: "#ffd700", textShadow: "0 0 40px rgba(255,215,0,0.5), 0 0 90px rgba(255,215,0,0.18)" }}>
              A Higher Tier
            </span>
          </h2>
          <p className="font-mono text-[0.86rem] text-isle-text3 leading-relaxed max-w-sm">
            Back The Pit and unlock exclusive perks. Every pledge keeps the server alive.
          </p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5" style={{ perspective: "1400px" }}>
          {TIERS.map((tier, i) => (
            <TierCard key={tier.id} tier={tier} delay={i * 85} />
          ))}
        </div>

        {/* Footer note */}
        <p className="font-mono text-[0.66rem] text-isle-text3 text-center mt-10 opacity-45 tracking-wide">
          Tiers sync automatically via Patreon API · Prices in USD · Cancel anytime
        </p>
      </div>
    </section>
  );
}
