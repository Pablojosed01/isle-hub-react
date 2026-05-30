import { useRef, useState } from "react";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import {
  CarnotaurusSil,
  SpinosaurusSil,
  GiganotosaurusSil,
  TriceratopsSil,
  TyrannosaurusSil,
  DilophosaurusSil,
} from "@/components/svg/SpeciesSilhouettes";
import { cn } from "@/lib/utils";

type DifficultyProps = { level: number; color: string };

function Difficulty({ level, color }: DifficultyProps) {
  return (
    <div className="flex gap-1 items-center">
      {[1, 2, 3, 4, 5].map(i => (
        <div
          key={i}
          className="h-1.5 w-4"
          style={{
            background: i <= level ? color : "rgba(255,255,255,0.08)",
            boxShadow: i <= level ? `0 0 5px ${color}` : "none",
          }}
        />
      ))}
    </div>
  );
}

const SPECIES = [
  {
    id: "carnotaurus",
    name: "Carnotaurus",
    role: "APEX PREDATOR",
    roleColor: "#ff6b00",
    glow: "rgba(255,107,0,0.35)",
    bg: "rgba(255,107,0,0.04)",
    desc: "Dual-horned theropod built for speed. Its short skull delivers a crushing bite rate — lethal in open terrain.",
    diet: "Carnivore",
    size: "Large",
    difficulty: 3,
    Sil: CarnotaurusSil,
  },
  {
    id: "spinosaurus",
    name: "Spinosaurus",
    role: "RIVER KING",
    roleColor: "#00e5ff",
    glow: "rgba(0,229,255,0.35)",
    bg: "rgba(0,229,255,0.04)",
    desc: "Semi-aquatic apex with a distinctive dorsal sail. Dominant near water — avoid confrontation in the shallows.",
    diet: "Carnivore",
    size: "Massive",
    difficulty: 4,
    Sil: SpinosaurusSil,
  },
  {
    id: "giganotosaurus",
    name: "Giganotosaurus",
    role: "ALPHA HUNTER",
    roleColor: "#ff2244",
    glow: "rgba(255,34,68,0.35)",
    bg: "rgba(255,34,68,0.04)",
    desc: "The continent's largest terrestrial predator. Relentless stamina and terrifying reach — the undisputed top of the food chain.",
    diet: "Carnivore",
    size: "Colossal",
    difficulty: 5,
    Sil: GiganotosaurusSil,
  },
  {
    id: "triceratops",
    name: "Triceratops",
    role: "ARMORED TANK",
    roleColor: "#ffd700",
    glow: "rgba(255,215,0,0.35)",
    bg: "rgba(255,215,0,0.04)",
    desc: "Three-horned ceratopsian with a bone frill shield. The herd's frontline — built to absorb punishment and retaliate.",
    diet: "Herbivore",
    size: "Large",
    difficulty: 2,
    Sil: TriceratopsSil,
  },
  {
    id: "tyrannosaurus",
    name: "Tyrannosaurus",
    role: "THE KING",
    roleColor: "#ff2244",
    glow: "rgba(255,34,68,0.35)",
    bg: "rgba(255,34,68,0.04)",
    desc: "The most feared predator on the island. Bone-crushing bite, terrifying presence, and unmatched raw power. Apex of the food chain.",
    diet: "Carnivore",
    size: "Colossal",
    difficulty: 5,
    Sil: TyrannosaurusSil,
  },
  {
    id: "dilophosaurus",
    name: "Dilophosaurus",
    role: "SWIFT HUNTER",
    roleColor: "#c084fc",
    glow: "rgba(192,132,252,0.35)",
    bg: "rgba(192,132,252,0.04)",
    desc: "Elegant double-crested theropod. Cunning and fast — relies on terrain mastery and pack coordination to survive.",
    diet: "Carnivore",
    size: "Medium",
    difficulty: 3,
    Sil: DilophosaurusSil,
  },
] as const;

function SpeciesCard({ species, delay }: { species: typeof SPECIES[number]; delay: number }) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const { ref: revealRef, visible } = useScrollReveal<HTMLDivElement>();
  const { Sil, roleColor, glow, bg } = species;

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(800px) rotateX(${-y * 7}deg) rotateY(${x * 7}deg) translateZ(8px)`;
  }

  function onLeave() {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = "perspective(800px) rotateX(0deg) rotateY(0deg) translateZ(0)";
  }

  return (
    <div
      ref={revealRef}
      className={cn("reveal-hidden", visible && "reveal-visible")}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <div
        ref={cardRef}
        onMouseMove={onMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => { onLeave(); setHovered(false); }}
        className="relative flex flex-col overflow-hidden select-none group"
        style={{
          transition: "transform 0.14s ease, box-shadow 0.3s ease",
          transformStyle: "preserve-3d",
          clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,20px 100%,0 calc(100% - 20px))",
          background: hovered
            ? `linear-gradient(155deg, ${bg} 0%, rgba(8,8,8,0.98) 60%)`
            : "linear-gradient(155deg, rgba(14,14,14,0.95) 0%, rgba(7,7,7,0.99) 100%)",
          border: `1px solid ${hovered ? `${roleColor}45` : `${roleColor}15`}`,
          boxShadow: hovered
            ? `0 20px 60px ${glow}, 0 0 0 1px ${roleColor}12`
            : "0 4px 24px rgba(0,0,0,0.6)",
        }}
      >
        {/* Top accent line */}
        <div
          className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none"
          style={{
            background: `linear-gradient(90deg, transparent, ${roleColor} 30%, ${roleColor} 70%, transparent)`,
            opacity: hovered ? 1 : 0.3,
            boxShadow: hovered ? `0 0 12px ${roleColor}` : "none",
            transition: "opacity 0.3s, box-shadow 0.3s",
          }}
        />

        {/* Silhouette area */}
        <div
          className="relative flex items-center justify-center py-8 px-4 overflow-hidden"
          style={{ minHeight: 140 }}
        >
          {/* Radial glow behind dino */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-400"
            style={{
              background: `radial-gradient(ellipse 65% 55% at 50% 60%, ${glow.replace("0.35", hovered ? "0.18" : "0.06")} 0%, transparent 75%)`,
            }}
          />

          {/* Species silhouette */}
          <div
            className="relative z-10 transition-all duration-400"
            style={{
              filter: hovered
                ? `drop-shadow(0 0 16px ${roleColor}) drop-shadow(0 0 32px ${roleColor}55) brightness(1.4)`
                : `drop-shadow(0 0 6px ${roleColor}50) brightness(0.75)`,
              transform: hovered ? "scale(1.07) translateY(-4px)" : "scale(1) translateY(0)",
            }}
          >
            <Sil
              fill={roleColor}
              opacity={hovered ? 0.95 : 0.55}
              className="w-32 h-auto"
            />
          </div>
        </div>

        {/* Info */}
        <div className="px-5 pb-6 flex flex-col gap-3">
          {/* Role badge */}
          <div className="flex items-center gap-2">
            <div
              className="w-1.5 h-1.5 rounded-sm"
              style={{ background: roleColor, boxShadow: `0 0 6px ${roleColor}` }}
            />
            <span className="font-mono text-[0.6rem] tracking-[3.5px] uppercase" style={{ color: roleColor }}>
              {species.role}
            </span>
          </div>

          {/* Name */}
          <h3
            className="font-heading text-[1.45rem] tracking-[2.5px] leading-none transition-colors duration-300"
            style={{ color: hovered ? roleColor : "var(--text-1)", textShadow: hovered ? `0 0 18px ${glow}` : "none" }}
          >
            {species.name}
          </h3>

          {/* Description */}
          <p className="font-mono text-[0.72rem] leading-relaxed text-isle-text3">
            {species.desc}
          </p>

          {/* Stats row */}
          <div
            className="flex items-center justify-between pt-3 mt-1"
            style={{ borderTop: `1px solid ${roleColor}15` }}
          >
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-[0.55rem] tracking-[2px] uppercase text-isle-text3">Diet</span>
              <span className="font-mono text-[0.72rem]" style={{ color: species.diet === "Carnivore" ? "#ff6b00" : "#4a8a3a" }}>
                {species.diet}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 items-center">
              <span className="font-mono text-[0.55rem] tracking-[2px] uppercase text-isle-text3">Size</span>
              <span className="font-mono text-[0.72rem] text-isle-text2">{species.size}</span>
            </div>
            <div className="flex flex-col gap-0.5 items-end">
              <span className="font-mono text-[0.55rem] tracking-[2px] uppercase text-isle-text3">Difficulty</span>
              <Difficulty level={species.difficulty} color={roleColor} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ActivityFeed() {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();

  return (
    <section className="relative py-16 sm:py-28 px-4 sm:px-8 overflow-hidden jungle-top jungle-glow-bottom">
      {/* Background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(ellipse 55% 50% at 20% 50%, rgba(255,107,0,0.03) 0%, transparent 65%),
            radial-gradient(ellipse 55% 50% at 80% 50%, rgba(255,34,68,0.025) 0%, transparent 65%),
            linear-gradient(180deg, rgba(5,5,5,1) 0%, rgba(9,9,9,1) 100%)
          `,
        }}
      />
      {/* Subtle hex grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: 0.016,
          backgroundImage: "linear-gradient(rgba(255,107,0,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,107,0,0.8) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      <div className="max-w-screen-xl mx-auto relative z-10">
        {/* Header */}
        <div
          ref={ref}
          className={cn("reveal-hidden mb-8 sm:mb-14", visible && "reveal-visible")}
        >
          <p
            className="font-heading mb-3 leading-none"
            style={{ fontSize: "clamp(4rem, 10vw, 9rem)", color: "rgba(255,107,0,0.07)", letterSpacing: "-2px", lineHeight: 1, userSelect: "none" }}
            aria-hidden
          >
            ROSTER
          </p>
          <h2
            className="font-heading leading-[0.88] tracking-[2px] uppercase mb-5 -mt-6 relative"
            style={{ fontSize: "clamp(2.8rem, 7vw, 6rem)" }}
          >
            Choose Your<br />
            <span style={{ color: "#ff6b00" }}>Species</span>
          </h2>
          <p className="font-mono text-[0.86rem] text-isle-text3 leading-relaxed max-w-md">
            Six distinct dinosaurs. Each with unique strengths, roles, and survival strategies. Master your species — or be hunted by those who did.
          </p>
        </div>

        {/* Species grid */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          style={{ perspective: "1200px" }}
        >
          {SPECIES.map((species, i) => (
            <SpeciesCard key={species.id} species={species} delay={i * 75} />
          ))}
        </div>

        {/* Footer note */}
        <p className="font-mono text-[0.65rem] text-isle-text3 text-center mt-10 opacity-40 tracking-wide">
          Species availability subject to server season · New dinosaurs added each major update
        </p>
      </div>
    </section>
  );
}
