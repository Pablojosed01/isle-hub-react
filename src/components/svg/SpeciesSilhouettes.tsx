import React from "react";
import carnotaurusSvg from "@/assets/dinos/carnotaurus.svg?raw";
import spinosaurusSvg from "@/assets/dinos/spinosaurus.svg?raw";
import triceratopsSvg from "@/assets/dinos/triceratops.svg?raw";
import tyrannosaurusSvg from "@/assets/dinos/tyrannosaurus.svg?raw";
import giganotosaurusSvg from "@/assets/dinos/giganotosaurus.svg?raw";
import dilophosaurusSvg from "@/assets/dinos/dilophosaurus.svg?raw";

export interface SilhouetteProps {
  fill?: string;
  opacity?: number;
  className?: string;
}

function makeSilhouette(rawSvg: string, viewBox: string) {
  return function Silhouette({ fill = "currentColor", opacity = 1, className = "" }: SilhouetteProps) {
    const inner = rawSvg
      .replace(/<\?xml[^>]*\?>/g, "")
      .replace(/<!DOCTYPE[^>]*>/g, "")
      .replace(/<svg[^>]*>/g, "")
      .replace(/<\/svg>/g, "")
      .replace(/<metadata>[\s\S]*?<\/metadata>/g, "")
      .replace(/fill="#000000"/g, `fill="${fill}"`);
    return (
      <svg viewBox={viewBox} className={className} style={{ opacity }}
        xmlns="http://www.w3.org/2000/svg" dangerouslySetInnerHTML={{ __html: inner }} />
    );
  };
}

function makeShapeSilhouette(render: (fill: string) => React.ReactNode, viewBox: string) {
  return function Silhouette({ fill = "currentColor", opacity = 1, className = "" }: SilhouetteProps) {
    return (
      <svg viewBox={viewBox} className={className} style={{ opacity }} xmlns="http://www.w3.org/2000/svg">
        {render(fill)}
      </svg>
    );
  };
}

// ── SVG-file-based silhouettes ────────────────────────────────────────────────
export const CarnotaurusSil    = makeSilhouette(carnotaurusSvg,    "0 0 1536 689");
export const SpinosaurusSil    = makeSilhouette(spinosaurusSvg,    "0 0 6238 2707");
export const TriceratopsSil    = makeSilhouette(triceratopsSvg,    "0 0 1536 656");
export const TyrannosaurusSil  = makeSilhouette(tyrannosaurusSvg,  "0 0 1536 463");
export const GiganotosaurusSil = makeSilhouette(giganotosaurusSvg, "0 0 4031 1223");
export const DilophosaurusSil  = makeSilhouette(dilophosaurusSvg,  "0 0 3942 1431");

// ── Inline shape silhouettes ──────────────────────────────────────────────────

// Stegosaurus — low quadruped, dorsal plates, thagomizer tail
export const StegosaurusSil = makeShapeSilhouette((fill) => {
  const plates: [number, number][] = [
    [108, 92], [144, 73], [180, 57], [216, 51],
    [252, 51], [288, 59], [324, 74], [360, 93],
  ];
  return (
    <>
      <ellipse cx="262" cy="188" rx="198" ry="52" fill={fill} />
      {plates.map(([x, tipY], i) => (
        <polygon key={i} points={`${x - 14},133 ${x},${tipY} ${x + 14},133`} fill={fill} />
      ))}
      {/* Neck + head */}
      <polygon points="400,154 450,152 462,170 462,200 450,207 400,207" fill={fill} />
      <ellipse cx="463" cy="178" rx="40" ry="27" fill={fill} />
      {/* Legs */}
      <rect x="130" y="232" width="20" height="40" rx="3" fill={fill} />
      <rect x="178" y="232" width="20" height="40" rx="3" fill={fill} />
      <rect x="334" y="232" width="20" height="40" rx="3" fill={fill} />
      <rect x="382" y="232" width="20" height="40" rx="3" fill={fill} />
      {/* Tail + thagomizer spikes */}
      <polygon points="64,150 64,222 8,186" fill={fill} />
      <polygon points="44,156 14,140 24,172" fill={fill} />
      <polygon points="44,216 14,230 24,200" fill={fill} />
    </>
  );
}, "0 0 540 280");

// Deinosuchus — giant crocodilian, long flat body
export const DeinochusSil = makeShapeSilhouette((fill) => (
  <>
    <ellipse cx="280" cy="115" rx="215" ry="42" fill={fill} />
    {/* Elongated snout */}
    <polygon points="495,89 605,102 605,128 495,141 458,133 458,97" fill={fill} />
    {/* Tooth bumps */}
    <polygon points="508,89 524,77 540,89" fill={fill} />
    <polygon points="548,83 564,71 578,83" fill={fill} />
    {/* Tail */}
    <polygon points="65,89 65,141 5,115" fill={fill} />
    {/* Scutes (dorsal bumps) */}
    {([145, 185, 225, 265, 305, 345, 385, 425] as number[]).map((x, i) => (
      <ellipse key={i} cx={x} cy={76} rx={12} ry={7} fill={fill} />
    ))}
    {/* Short splayed legs */}
    <polygon points="153,149 169,147 174,173 162,179 146,177 143,161" fill={fill} />
    <polygon points="218,151 234,149 239,171 227,177 214,177 210,163" fill={fill} />
    <polygon points="354,151 370,149 375,171 363,177 350,177 346,163" fill={fill} />
    <polygon points="416,149 432,147 437,173 421,179 407,177 404,161" fill={fill} />
  </>
), "0 0 625 198");

// Pachycephalosaurus — bipedal, signature large dome head
export const PachycephalosaurusSil = makeShapeSilhouette((fill) => (
  <>
    <ellipse cx="155" cy="165" rx="62" ry="70" fill={fill} />
    <polygon points="122,104 188,104 192,140 118,140" fill={fill} />
    {/* Dome */}
    <circle cx="155" cy="67" r="51" fill={fill} />
    <ellipse cx="174" cy="98" rx="30" ry="16" fill={fill} />
    {/* Small arms */}
    <polygon points="97,138 58,150 51,169 76,169 87,152 102,148" fill={fill} />
    {/* Thighs */}
    <ellipse cx="130" cy="226" rx="30" ry="38" fill={fill} />
    <ellipse cx="180" cy="226" rx="30" ry="38" fill={fill} />
    {/* Lower legs */}
    <rect x="114" y="252" width="20" height="50" rx="4" fill={fill} />
    <rect x="166" y="252" width="20" height="50" rx="4" fill={fill} />
    <ellipse cx="124" cy="305" rx="22" ry="8" fill={fill} />
    <ellipse cx="176" cy="305" rx="22" ry="8" fill={fill} />
    {/* Short tail */}
    <polygon points="206,157 250,141 260,164 216,175" fill={fill} />
  </>
), "0 0 310 320");

// Gallimimus — ostrich-like ornithomimosaur, very long legs and neck
export const GallimimusSil = makeShapeSilhouette((fill) => (
  <>
    {/* Body */}
    <ellipse cx="145" cy="128" rx="58" ry="48" fill={fill} />
    {/* Long curved neck */}
    <polygon points="148,82 168,82 176,30 162,24 146,30 138,82" fill={fill} />
    {/* Small round head */}
    <circle cx="163" cy="18" r="18" fill={fill} />
    {/* Flat beak */}
    <polygon points="177,13 212,18 212,24 177,25" fill={fill} />
    {/* Vestigial arms */}
    <polygon points="106,108 68,118 60,136 82,138 94,122 110,118" fill={fill} />
    {/* Tail */}
    <polygon points="192,110 250,94 256,116 198,130" fill={fill} />
    {/* Thighs */}
    <ellipse cx="128" cy="188" rx="26" ry="42" fill={fill} />
    <ellipse cx="168" cy="188" rx="26" ry="42" fill={fill} />
    {/* Long lower legs */}
    <rect x="113" y="222" width="16" height="72" rx="4" fill={fill} />
    <rect x="158" y="222" width="16" height="72" rx="4" fill={fill} />
    {/* Three-toed feet */}
    <polygon points="97,295 133,290 133,300 97,300" fill={fill} />
    <polygon points="145,295 181,290 181,300 145,300" fill={fill} />
  </>
), "0 0 270 310");

// Maiasaura — hadrosaur with flat duck bill, nurturing herd herbivore
export const MaiasauraSil = makeShapeSilhouette((fill) => (
  <>
    <ellipse cx="205" cy="168" rx="158" ry="70" fill={fill} />
    {/* Neck */}
    <polygon points="295,105 348,93 366,120 320,136" fill={fill} />
    {/* Head */}
    <ellipse cx="360" cy="100" rx="50" ry="27" fill={fill} />
    {/* Duck bill */}
    <polygon points="378,88 450,98 450,113 378,119 350,110" fill={fill} />
    {/* Low flat crest */}
    <ellipse cx="337" cy="75" rx="22" ry="10" fill={fill} />
    {/* Front legs */}
    <rect x="110" y="230" width="24" height="52" rx="4" fill={fill} />
    <rect x="158" y="230" width="24" height="52" rx="4" fill={fill} />
    {/* Back legs */}
    <rect x="250" y="226" width="28" height="60" rx="4" fill={fill} />
    <rect x="300" y="226" width="28" height="60" rx="4" fill={fill} />
    {/* Tail */}
    <polygon points="48,127 48,200 5,163" fill={fill} />
  </>
), "0 0 480 295");

// Pteranodon — flying reptile with large wingspan and cranial crest
export const PteranodonSil = makeShapeSilhouette((fill) => (
  <>
    {/* Left wing membrane */}
    <polygon points="250,138 8,25 8,215 250,168" fill={fill} />
    {/* Right wing membrane */}
    <polygon points="250,130 492,55 492,78 260,158" fill={fill} />
    {/* Body */}
    <ellipse cx="250" cy="152" rx="32" ry="23" fill={fill} />
    {/* Neck */}
    <polygon points="258,132 305,116 318,134 270,148" fill={fill} />
    {/* Head */}
    <ellipse cx="320" cy="122" rx="24" ry="16" fill={fill} />
    {/* Long beak */}
    <polygon points="308,114 492,71 492,91 310,132" fill={fill} />
    {/* Cranial crest — distinctive long backward spike */}
    <polygon points="301,112 193,47 314,118" fill={fill} />
    {/* Legs */}
    <rect x="240" y="168" width="9" height="28" rx="2" fill={fill} />
    <rect x="260" y="168" width="9" height="28" rx="2" fill={fill} />
  </>
), "0 0 500 250");

// ── Full species map (all 22 species) ─────────────────────────────────────────
export const SPECIES_SILHOUETTE: Record<string, React.ComponentType<SilhouetteProps>> = {
  // SVG-file-based (6)
  Carnotaurus:    CarnotaurusSil,
  Spinosaurus:    SpinosaurusSil,
  Triceratops:    TriceratopsSil,
  Tyrannosaurus:  TyrannosaurusSil,
  Giganotosaurus: GiganotosaurusSil,
  Dilophosaurus:  DilophosaurusSil,

  // New unique inline shapes (6)
  Stegosaurus:        StegosaurusSil,
  Deinosuchus:        DeinochusSil,
  Pachycephalosaurus: PachycephalosaurusSil,
  Gallimimus:         GallimimusSil,
  Maiasaura:          MaiasauraSil,
  Pteranodon:         PteranodonSil,

  // Mapped to similar body plan (10)
  Allosaurus:     GiganotosaurusSil,   // large theropod
  Herrerasaurus:  CarnotaurusSil,      // primitive mid-tier carnivore
  Ceratosaurus:   CarnotaurusSil,      // horned bipedal carnivore
  Beipiaosaurus:  CarnotaurusSil,      // upright bipedal (therizinosaur)
  Diabloceratops: TriceratopsSil,      // ceratopsian
  Tenontosaurus:  MaiasauraSil,        // large ornithopod herbivore
  Hypsilophodon:  GallimimusSil,       // small fast bipedal herbivore
  Dryosaurus:     DilophosaurusSil,    // small nimble biped
  Omniraptor:     DilophosaurusSil,    // raptor-like omnivore
  Troodon:        DilophosaurusSil,    // small intelligent predator
};
