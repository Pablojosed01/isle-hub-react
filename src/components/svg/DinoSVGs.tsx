import { SVGProps } from "react";

type SvgProps = SVGProps<SVGSVGElement>;

/* T-Rex silhouette — walks right */
export function TRexSilhouette({ fill = "rgba(18,45,12,0.85)", ...props }: SvgProps & { fill?: string }) {
  return (
    <svg viewBox="0 0 140 95" fill={fill} xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M8,87 L18,78 L22,60 L30,48 L36,32 L50,26 L63,30 L68,20 L80,13
               L96,15 L104,26 L112,22 L120,30 L118,44 L113,54 L120,65 L124,80
               L126,87 L115,90 L108,74 L100,66 L92,78 L83,88 L73,90 L48,90
               L42,74 L36,66 L28,80 L18,90 Z" />
      <path d="M50,26 L44,18 L48,10 L56,8 L62,14 L63,30 Z" />
    </svg>
  );
}

/* Raptor silhouette — lean, fast-looking */
export function RaptorSilhouette({ fill = "rgba(16,42,10,0.8)", ...props }: SvgProps & { fill?: string }) {
  return (
    <svg viewBox="0 0 100 72" fill={fill} xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M4,66 L12,58 L16,44 L22,32 L34,24 L48,26 L54,16 L66,11
               L76,14 L78,28 L82,40 L84,58 L76,62 L72,50 L66,58 L58,64
               L40,64 L34,50 L28,58 L20,66 Z" />
      <path d="M54,16 L50,8 L58,3 L66,8 L66,11 Z" />
    </svg>
  );
}

/* Brachiosaurus silhouette — large, left-facing reverse */
export function BrachSilhouette({ fill = "rgba(15,38,10,0.75)", ...props }: SvgProps & { fill?: string }) {
  return (
    <svg viewBox="0 0 200 130" fill={fill} xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M8,118 L18,106 L22,88 L28,68 L34,50 L40,32 L46,16 L54,6
               L64,2 L74,6 L78,18 L76,34 L72,50 L80,44 L90,36 L102,32
               L118,34 L126,46 L128,60 L132,74 L138,88 L142,102 L144,118
               L132,122 L126,106 L116,96 L106,110 L96,120 L86,122 L52,122
               L44,106 L36,96 L26,110 L14,122 Z" />
    </svg>
  );
}

/* Small dino head — for logo / icons */
export function DinoHeadIcon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path d="M4,20 L7,17 L8,13 L10,9 L14,6 L18,7 L20,10 L20,14 L18,16
               L20,18 L21,21 L17,21 L16,18 L14,20 L10,21 L7,21 Z" />
      <circle cx="15" cy="9" r="1.2" fill="#0a0a0a" />
    </svg>
  );
}

/* Fragment / gem icon */
export function FragmentIcon({ className, size = 20 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5" />
      <polyline points="2,8.5 12,12 22,8.5" />
      <line x1="12" y1="12" x2="12" y2="22" />
    </svg>
  );
}

/* Tier rank icons — geometric, not emoji */
export function TierIcon({ tier, size = 52 }: { tier: "lone_survivor" | "pack_hunter" | "alpha" | "one_above_all"; size?: number }) {
  const configs = {
    lone_survivor: { fill: "#4ade80", stroke: "#22c55e" },
    pack_hunter:   { fill: "#fb923c", stroke: "#ea580c" },
    alpha:         { fill: "#f43f5e", stroke: "#e11d48" },
    one_above_all: { fill: "#ffd700", stroke: "#cc9900" },
  };
  const { fill, stroke } = configs[tier];

  if (tier === "one_above_all") {
    return (
      <svg width={size} height={size} viewBox="0 0 52 52" xmlns="http://www.w3.org/2000/svg">
        <polygon points="26,2 50,14 50,38 26,50 2,38 2,14" fill={fill} stroke={stroke} strokeWidth="1.5" opacity="0.9" />
        <polygon points="26,10 42,18 42,34 26,42 10,34 10,18" fill="none" stroke={stroke} strokeWidth="1" opacity="0.5" />
        <polygon points="26,18 36,23 36,31 26,36 16,31 16,23" fill={stroke} opacity="0.35" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 52 52" xmlns="http://www.w3.org/2000/svg">
      <polygon points="26,4 48,16 48,36 26,48 4,36 4,16" fill={fill} stroke={stroke} strokeWidth="1.5" opacity="0.85" />
      <polygon points="26,12 40,20 40,32 26,40 12,32 12,20" fill="none" stroke={stroke} strokeWidth="1" opacity="0.4" />
    </svg>
  );
}
