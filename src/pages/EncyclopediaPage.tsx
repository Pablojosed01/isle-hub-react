import { useState, useEffect } from "react";
import { Search, X } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { SPECIES_SILHOUETTE } from "@/components/svg/SpeciesSilhouettes";
import { DINO_LOCAL_FILES } from "@/data/dinoImages";
import { DINO_DATA, DIET_COLOR, DIFFICULTY_COLOR, SIZE_ORDER, type DinoInfo, type Diet, type Difficulty } from "@/data/dinoData";

const DIET_LABEL: Record<Diet, string> = {
  carnivore: "Carnivores", herbivore: "Herbivores", omnivore: "Omnivores",
};
import { cn } from "@/lib/utils";

const SIZE_LABEL: Record<string, string> = {
  small: "Small", medium: "Medium", large: "Large", massive: "Massive",
};
const DIET_ORDER: Record<string, number> = { carnivore: 0, herbivore: 1, omnivore: 2 };
const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced",
};

const TIER: Record<string, { label: string; color: string; bg: string; glow: string }> = {
  legendary: { label: "LEGENDARY", color: "#ffd700", bg: "rgba(255,215,0,0.14)",  glow: "rgba(255,215,0,0.2)" },
  epic:      { label: "EPIC",      color: "#c084fc", bg: "rgba(192,132,252,0.14)", glow: "rgba(192,132,252,0.18)" },
  rare:      { label: "RARE",      color: "#00e5ff", bg: "rgba(0,229,255,0.12)",   glow: "rgba(0,229,255,0.15)" },
  uncommon:  { label: "UNCOMMON",  color: "#4ade80", bg: "rgba(74,222,128,0.10)",  glow: "rgba(74,222,128,0.12)" },
  common:    { label: "COMMON",    color: "#94a3b8", bg: "rgba(148,163,184,0.08)", glow: "transparent" },
};

function getTier(dino: DinoInfo) {
  if (dino.size === "massive") return TIER.legendary;
  if (dino.size === "large" && dino.difficulty === "advanced") return TIER.epic;
  if (dino.size === "large" || dino.difficulty === "advanced") return TIER.rare;
  if (dino.difficulty === "intermediate") return TIER.uncommon;
  return TIER.common;
}

function DinoArt({ species, dietColor, className }: { species: string; dietColor: string; className?: string }) {
  const [err, setErr] = useState(false);
  const localSrc  = DINO_LOCAL_FILES[species];
  const Silhouette = SPECIES_SILHOUETTE[species];

  if (localSrc && !err) {
    return (
      <img
        src={localSrc}
        alt={species}
        onError={() => setErr(true)}
        className={cn("w-full h-full object-contain", className)}
        style={{ filter: `drop-shadow(0 4px 20px ${dietColor}50)` }}
      />
    );
  }
  if (Silhouette) {
    return (
      <div className={cn("w-full h-full", className)}>
        <Silhouette fill={dietColor} opacity={0.88} className="w-full h-full"
          // @ts-ignore
          style={{ filter: `drop-shadow(0 0 18px ${dietColor}35)` }} />
      </div>
    );
  }
  return null;
}

function DinoCard({ dino, onClick }: { dino: DinoInfo; onClick: () => void }) {
  const dietColor = DIET_COLOR[dino.diet];
  const tier = getTier(dino);
  const available = dino.available !== false;

  return (
    <button onClick={available ? onClick : undefined}
      className="relative text-left group w-full transition-all duration-300 hover:-translate-y-1.5 focus:outline-none"
      style={{ opacity: available ? 1 : 0.6, cursor: available ? "pointer" : "default" }}>
      {/* Outer glow on hover */}
      <div className="absolute -inset-[1px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        style={{ boxShadow: `0 0 24px ${dietColor}30, 0 0 48px ${dietColor}12` }} />

      <div className="relative overflow-hidden" style={{
        background: "linear-gradient(165deg, rgba(10,15,10,0.99) 0%, rgba(5,8,5,0.99) 100%)",
        border: `1px solid ${dietColor}30`,
      }}>
        {/* Top accent line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] z-10 pointer-events-none"
          style={{ background: `linear-gradient(90deg, transparent 5%, ${dietColor}80 30%, ${dietColor}80 70%, transparent 95%)` }} />

        {/* Corner brackets */}
        {[["top-0 left-0 border-t border-l", "0 0 0"], ["top-0 right-0 border-t border-r", "0 0 0"], ["bottom-0 left-0 border-b border-l", "0 0 0"], ["bottom-0 right-0 border-b border-r", "0 0 0"]].map(([pos], i) => (
          <div key={i} className={`absolute ${pos} w-3.5 h-3.5 z-10 pointer-events-none`}
            style={{ borderColor: `${dietColor}55` }} />
        ))}

        {/* Art area */}
        <div className="relative h-44 flex items-center justify-center overflow-hidden"
          style={{ background: `radial-gradient(ellipse 80% 65% at 50% 75%, ${dietColor}16 0%, transparent 70%)` }}>

          {/* Tier / Coming Soon badge */}
          {available ? (
            <div className="absolute top-2.5 left-2.5 z-20 px-2 py-[3px] font-mono text-[0.5rem] tracking-[2px] uppercase"
              style={{ background: tier.bg, border: `1px solid ${tier.color}55`, color: tier.color }}>
              {tier.label}
            </div>
          ) : (
            <div className="absolute top-2.5 left-2.5 z-20 px-2 py-[3px] font-mono text-[0.5rem] tracking-[2px] uppercase"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.2)", color: "rgba(255,255,255,0.5)" }}>
              Coming Soon
            </div>
          )}

          {/* Diet badge */}
          <div className="absolute top-2.5 right-2.5 z-20 px-2 py-[3px] font-mono text-[0.5rem] tracking-[1.5px] uppercase"
            style={{ background: `${dietColor}18`, border: `1px solid ${dietColor}50`, color: dietColor }}>
            {dino.diet}
          </div>

          {/* Dino art */}
          <div className="w-full h-full px-6 py-3 transition-transform duration-500 group-hover:scale-108">
            <DinoArt species={dino.species} dietColor={dietColor} className="px-2 py-1" />
          </div>

          {/* Bottom gradient fade */}
          <div className="absolute bottom-0 left-0 right-0 h-12 pointer-events-none z-10"
            style={{ background: "linear-gradient(to top, rgba(6,9,5,1) 0%, transparent 100%)" }} />
        </div>

        {/* Info */}
        <div className="px-4 pt-2 pb-4">
          <p className="font-mono text-[0.55rem] tracking-[3px] uppercase mb-0.5" style={{ color: `${dietColor}88` }}>
            {dino.diet} · {SIZE_LABEL[dino.size]}
          </p>
          <h3 className="font-heading text-[1.08rem] tracking-[2px] uppercase leading-none mb-2.5 transition-colors duration-200"
            style={{ color: "#dde8dd" }}>
            {dino.species}
          </h3>

          {/* Traits */}
          <div className="flex flex-wrap gap-1">
            {dino.traits.slice(0, 2).map(t => (
              <span key={t} className="font-mono text-[0.47rem] tracking-[1.5px] uppercase px-1.5 py-[3px]"
                style={{ background: `${dietColor}08`, border: `1px solid ${dietColor}25`, color: `${dietColor}99` }}>
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom difficulty strip */}
        <div className="px-4 py-2 flex items-center justify-between"
          style={{ borderTop: `1px solid rgba(255,255,255,0.05)`, background: "rgba(0,0,0,0.2)" }}>
          <span className="font-mono text-[0.52rem] tracking-[2px] uppercase" style={{ color: DIFFICULTY_COLOR[dino.difficulty] }}>
            {DIFFICULTY_LABEL[dino.difficulty]}
          </span>
          <span className="font-mono text-[0.52rem] text-isle-text3 opacity-40">View →</span>
        </div>
      </div>
    </button>
  );
}

function DetailModal({ dino, onClose }: { dino: DinoInfo; onClose: () => void }) {
  const dietColor = DIET_COLOR[dino.diet];
  const diffColor = DIFFICULTY_COLOR[dino.difficulty];
  const tier = getTier(dino);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 overflow-y-auto">
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg my-auto"
        style={{
          background: "linear-gradient(165deg, rgba(10,15,10,0.99) 0%, rgba(5,8,5,0.99) 100%)",
          border: `1px solid ${dietColor}35`,
          boxShadow: `0 0 80px ${dietColor}18, 0 0 160px ${dietColor}08`,
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: `linear-gradient(90deg, transparent 5%, ${dietColor} 30%, ${dietColor} 70%, transparent 95%)` }} />
        {/* Corner brackets */}
        {[["top-0 left-0 border-t-2 border-l-2", ""], ["top-0 right-0 border-t-2 border-r-2", ""], ["bottom-0 left-0 border-b-2 border-l-2", ""], ["bottom-0 right-0 border-b-2 border-r-2", ""]].map(([pos], i) => (
          <div key={i} className={`absolute ${pos} w-5 h-5 z-10 pointer-events-none`}
            style={{ borderColor: `${dietColor}60` }} />
        ))}

        <button onClick={onClose}
          className="absolute top-4 right-4 z-30 w-7 h-7 flex items-center justify-center transition-colors"
          style={{ background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.5)" }}>
          <X size={13} />
        </button>

        {/* Art header */}
        <div className="relative h-52 flex items-center justify-center overflow-hidden"
          style={{ background: `radial-gradient(ellipse 80% 70% at 50% 70%, ${dietColor}20 0%, transparent 70%)` }}>
          <div className="w-full h-full px-10 py-4">
            <DinoArt species={dino.species} dietColor={dietColor} className="px-4 py-2" />
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
            style={{ background: "linear-gradient(to top, rgba(8,12,8,1) 0%, transparent 100%)" }} />
          <div className="absolute bottom-3 left-5 flex gap-2 z-10">
            <span className="font-mono text-[0.58rem] tracking-[2px] uppercase px-2 py-0.5"
              style={{ background: tier.bg, border: `1px solid ${tier.color}50`, color: tier.color }}>
              {tier.label}
            </span>
            <span className="font-mono text-[0.58rem] tracking-[1.5px] uppercase px-2 py-0.5"
              style={{ background: `${dietColor}18`, border: `1px solid ${dietColor}50`, color: dietColor }}>
              {dino.diet}
            </span>
            <span className="font-mono text-[0.58rem] tracking-[2px] uppercase px-2 py-0.5"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.45)" }}>
              {SIZE_LABEL[dino.size]}
            </span>
          </div>
        </div>

        <div className="p-6">
          <h2 className="font-heading text-[1.85rem] tracking-[4px] uppercase mb-0.5" style={{ color: "#e8e8e8" }}>{dino.species}</h2>
          <p className="font-mono text-[0.6rem] tracking-[2px] uppercase mb-3" style={{ color: diffColor }}>
            {DIFFICULTY_LABEL[dino.difficulty]} · {SIZE_LABEL[dino.size]}
          </p>
          <p className="font-mono text-[0.72rem] text-isle-text2 leading-relaxed mb-5">{dino.description}</p>

          {/* Playstyle */}
          <div className="mb-4 p-4" style={{ background: `${dietColor}07`, border: `1px solid ${dietColor}20` }}>
            <p className="font-mono text-[0.57rem] tracking-[3px] uppercase mb-2" style={{ color: dietColor }}>// Playstyle</p>
            <p className="font-mono text-[0.71rem] text-isle-text2 leading-relaxed">{dino.playstyle}</p>
          </div>

          {/* Traits */}
          <div className="mb-4">
            <p className="font-mono text-[0.57rem] tracking-[3px] uppercase text-isle-text3 mb-2">Key Traits</p>
            <div className="flex flex-wrap gap-1.5">
              {dino.traits.map(t => (
                <span key={t} className="font-mono text-[0.58rem] tracking-[1.5px] uppercase px-2 py-1"
                  style={{ background: `${dietColor}10`, border: `1px solid ${dietColor}28`, color: dietColor }}>
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5" style={{ background: "rgba(74,222,128,0.05)", border: "1px solid rgba(74,222,128,0.18)" }}>
              <p className="font-mono text-[0.57rem] tracking-[3px] uppercase mb-2.5" style={{ color: "#4ade80" }}>Strengths</p>
              <ul className="flex flex-col gap-1.5">
                {dino.strengthsWeaknesses.strengths.map(s => (
                  <li key={s} className="font-mono text-[0.62rem] text-isle-text2 flex gap-1.5 items-start">
                    <span style={{ color: "#4ade80" }} className="flex-shrink-0">+</span>{s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-3.5" style={{ background: "rgba(244,63,94,0.05)", border: "1px solid rgba(244,63,94,0.18)" }}>
              <p className="font-mono text-[0.57rem] tracking-[3px] uppercase mb-2.5" style={{ color: "#f43f5e" }}>Weaknesses</p>
              <ul className="flex flex-col gap-1">
                {dino.strengthsWeaknesses.weaknesses.map(w => (
                  <li key={w} className="font-mono text-[0.62rem] text-isle-text2 flex gap-1.5 items-start">
                    <span style={{ color: "#f43f5e" }} className="flex-shrink-0">−</span>{w}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EncyclopediaPage() {
  const [search, setSearch]     = useState("");
  const [diet, setDiet]         = useState<Diet | "all">("all");
  const [difficulty, setDiff]   = useState<Difficulty | "all">("all");
  const [selected, setSelected] = useState<DinoInfo | null>(null);

  useEffect(() => { document.title = "Encyclopedia | The Pit"; }, []);

  const filtered = DINO_DATA
    .filter(d => diet === "all" || d.diet === diet)
    .filter(d => difficulty === "all" || d.difficulty === difficulty)
    .filter(d => !search || d.species.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const dietDiff = DIET_ORDER[a.diet] - DIET_ORDER[b.diet];
      if (dietDiff !== 0) return dietDiff;
      if (SIZE_ORDER[b.size] !== SIZE_ORDER[a.size]) return SIZE_ORDER[b.size] - SIZE_ORDER[a.size];
      return a.species.localeCompare(b.species);
    });

  const dietCounts = (["carnivore", "herbivore", "omnivore"] as Diet[]).map(d => ({
    diet: d, count: DINO_DATA.filter(x => x.diet === d).length,
  }));

  return (
    <AppLayout>
      {selected && <DetailModal dino={selected} onClose={() => setSelected(null)} />}

      {/* Header */}
      <div className="relative mb-7 overflow-hidden flex items-center justify-between flex-wrap gap-4 px-5 sm:px-7 py-5 sm:py-6"
        style={{
          clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
          background: "linear-gradient(125deg, rgba(90,170,48,0.1) 0%, rgba(6,9,4,0.92) 60%)",
          border: "1px solid rgba(90,170,48,0.18)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg, #5aaa30 0%, #5aaa3040 50%, transparent 100%)", boxShadow: "0 0 14px rgba(90,170,48,0.4)" }} />
        <div>
          <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Survival Guide</p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Encyclopedia</h1>
        </div>
        <p className="font-mono text-[0.72rem] text-isle-text3">{DINO_DATA.length} species documented</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-x-6 gap-y-3 mb-6 items-center">
        {/* Search */}
        <div className="relative min-w-[200px]">
          <Search size={11} className="absolute left-3 top-1/2 -translate-y-1/2 text-isle-text3" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search species..."
            className="w-full bg-black/40 border border-white/10 pl-8 pr-3 py-2 font-mono text-[0.75rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors"
            style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }} />
        </div>

        {/* Diet filters */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button onClick={() => setDiet("all")}
            className={cn("flex items-center gap-1.5 px-3 py-1.5 font-mono text-[0.65rem] tracking-[1px] uppercase transition-all border",
              diet === "all" ? "border-white/30 text-isle-text1" : "border-white/08 text-isle-text3 hover:border-white/20")}>
            All <span className="opacity-50">{DINO_DATA.length}</span>
          </button>
          {dietCounts.map(({ diet: d, count }) => (
            <button key={d} onClick={() => setDiet(d)}
              className="flex items-center gap-1.5 px-3 py-1.5 font-mono text-[0.65rem] tracking-[1px] uppercase transition-all border"
              style={diet === d ? {
                background: `${DIET_COLOR[d]}15`, border: `1px solid ${DIET_COLOR[d]}45`, color: DIET_COLOR[d],
              } : { borderColor: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }}>
              {d} <span className="opacity-50">{count}</span>
            </button>
          ))}
        </div>

        {/* Experience filters */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-mono text-[0.54rem] tracking-[3px] uppercase mr-1" style={{ color: "rgba(255,255,255,0.2)" }}>
            Experience
          </span>
          {(["all", "beginner", "intermediate", "advanced"] as const).map(d => (
            <button key={d} onClick={() => setDiff(d)}
              className="px-3 py-1.5 font-mono text-[0.65rem] tracking-[1px] uppercase transition-all border"
              style={difficulty === d ? {
                background: d === "all" ? "transparent" : `${DIFFICULTY_COLOR[d as Difficulty]}15`,
                borderColor: d === "all" ? "rgba(255,255,255,0.3)" : `${DIFFICULTY_COLOR[d as Difficulty]}45`,
                color: d === "all" ? "rgba(255,255,255,0.8)" : DIFFICULTY_COLOR[d as Difficulty],
              } : { borderColor: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }}>
              {d === "all" ? "All" : d}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-3 mb-5">
        <span className="font-mono text-[0.62rem] text-isle-text3">{filtered.length} species shown</span>
      </div>

      {/* Grid — grouped by diet */}
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <p className="font-mono text-[0.8rem] tracking-[3px] uppercase text-isle-text3 opacity-40">No species match your filters</p>
        </div>
      ) : (
        <div className="flex flex-col gap-10">
          {(["carnivore", "herbivore", "omnivore"] as Diet[])
            .map(d => ({ diet: d, dinos: filtered.filter(x => x.diet === d) }))
            .filter(g => g.dinos.length > 0)
            .map(({ diet: d, dinos }) => (
              <section key={d}>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: DIET_COLOR[d] }} />
                  <span className="font-mono text-[0.6rem] tracking-[4px] uppercase font-bold" style={{ color: DIET_COLOR[d] }}>
                    {DIET_LABEL[d]}
                  </span>
                  <span className="font-mono text-[0.55rem]" style={{ color: `${DIET_COLOR[d]}60` }}>
                    {dinos.length} species
                  </span>
                  <div className="flex-1 h-[1px]" style={{ background: `linear-gradient(90deg, ${DIET_COLOR[d]}30, transparent)` }} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
                  {dinos.map(dino => (
                    <DinoCard key={dino.species} dino={dino} onClick={() => setSelected(dino)} />
                  ))}
                </div>
              </section>
            ))
          }
        </div>
      )}
    </AppLayout>
  );
}
