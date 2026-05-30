import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}", "./index.html"],
  theme: {
    extend: {
      fontFamily: {
        heading: ["Bebas Neue", "Orbitron", "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ["Inter", "sans-serif"],
      },
      colors: {
        isle: {
          green:  "#d4520a",   // ember orange — primary accent
          orange: "#b87820",   // dark amber-gold — secondary accent
          yellow: "#c8960a",   // earthy gold (tier colors)
          red:    "#8b2020",   // blood red
          cyan:   "#3d7a28",   // jungle green — tertiary accent
          alive:  "#5aaa30",   // bright green (live indicators only)
          bone:   "#e8d0a0",   // warm ivory/bone highlights
          bg0:    "#050302",
          bg1:    "#0a0704",
          bg2:    "#0f0c06",
          bg3:    "#151008",
          bg4:    "#1c140a",
          text1:  "#e8d0a0",   // warm bone
          text2:  "#9a7a50",   // aged parchment
          text3:  "#5a4030",   // dark earth
        },
      },
      keyframes: {
        "glitch-a": {
          "0%,100%":  { clipPath: "inset(0 0 98% 0)", transform: "translate(-5px)" },
          "8%":       { clipPath: "inset(42% 0 40% 0)", transform: "translate(5px)" },
          "16%":      { clipPath: "inset(82% 0 2% 0)", transform: "translate(-3px)" },
          "32%":      { clipPath: "inset(62% 0 22% 0)", transform: "translate(-4px)" },
          "48%":      { clipPath: "inset(4% 0 92% 0)", transform: "translate(-5px)" },
          "64%":      { clipPath: "inset(18% 0 68% 0)", transform: "translate(-2px)" },
          "80%":      { clipPath: "inset(50% 0 32% 0)", transform: "translate(-3px)" },
        },
        "glitch-b": {
          "0%,100%":  { clipPath: "inset(0 0 96% 0)", transform: "translate(5px)", filter: "hue-rotate(0deg)" },
          "15%":      { clipPath: "inset(58% 0 28% 0)", transform: "translate(-5px)", filter: "hue-rotate(90deg)" },
          "35%":      { clipPath: "inset(74% 0 12% 0)", transform: "translate(-4px)", filter: "hue-rotate(180deg)" },
          "55%":      { clipPath: "inset(86% 0 4% 0)", transform: "translate(-5px)", filter: "hue-rotate(270deg)" },
          "75%":      { clipPath: "inset(38% 0 46% 0)", transform: "translate(3px)" },
        },
        "pulse-dot": {
          "0%,100%": { opacity: "1", transform: "scale(1)" },
          "50%":     { opacity: "0.3", transform: "scale(0.65)" },
        },
        "pulse-glow": {
          "0%,100%": { boxShadow: "0 0 8px rgba(212,82,10,0.5), 0 0 20px rgba(212,82,10,0.2)" },
          "50%":     { boxShadow: "0 0 22px rgba(212,82,10,1), 0 0 55px rgba(212,82,10,0.5), 0 0 90px rgba(212,82,10,0.2)" },
        },
        "dino-march": {
          from: { transform: "translateX(-350px)" },
          to:   { transform: "translateX(calc(100vw + 550px))" },
        },
        "dino-march-rev": {
          from: { transform: "translateX(calc(100vw + 550px)) scaleX(-1)" },
          to:   { transform: "translateX(-550px) scaleX(-1)" },
        },
        "scanline-sweep": {
          "0%":   { top: "-15%" },
          "100%": { top: "115%" },
        },
        "fog-breathe": {
          "0%,100%": { opacity: "0.55", transform: "scaleX(1) translateY(0)" },
          "40%":     { opacity: "0.72", transform: "scaleX(1.06) translateY(-12px)" },
          "70%":     { opacity: "0.35", transform: "scaleX(0.97) translateY(-6px)" },
        },
        "grain-shift": {
          "0%":  { transform: "translate(0,0)" },
          "20%": { transform: "translate(1%,2%)" },
          "40%": { transform: "translate(3%,-2%)" },
          "60%": { transform: "translate(1%,-1%)" },
          "80%": { transform: "translate(2%,-3%)" },
        },
        "border-chase": {
          "0%":   { backgroundPosition: "0% 50%" },
          "50%":  { backgroundPosition: "100% 50%" },
          "100%": { backgroundPosition: "0% 50%" },
        },
        "neon-flicker": {
          "0%,18%,20%,22%,53%,55%,100%": { textShadow: "0 0 8px #d4520a, 0 0 20px #d4520a, 0 0 45px rgba(212,82,10,0.6)" },
          "19%,21%,54%": { textShadow: "none" },
        },
        "rise-fade": {
          from: { opacity: "0", transform: "translateY(36px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
        "particle-fall": {
          "0%":   { transform: "translateY(-30px) translateX(0) rotate(0deg)", opacity: "0" },
          "5%":   { opacity: "1" },
          "90%":  { opacity: "0.6" },
          "100%": { transform: "translateY(110vh) translateX(var(--drift,40px)) rotate(720deg)", opacity: "0" },
        },
        "shimmer-holo": {
          "0%":   { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "glitch-a":      "glitch-a 4s ease-in-out infinite 0.6s",
        "glitch-b":      "glitch-b 4s ease-in-out infinite 1.2s",
        "pulse-dot":     "pulse-dot 1.6s ease-in-out infinite",
        "pulse-glow":    "pulse-glow 2.4s ease-in-out infinite",
        "dino-march":    "dino-march linear infinite",
        "dino-march-rev":"dino-march-rev linear infinite",
        "scanline-sweep":"scanline-sweep 10s linear infinite",
        "fog-breathe":   "fog-breathe ease-in-out infinite",
        "grain-shift":   "grain-shift 0.4s steps(1) infinite",
        "border-chase":  "border-chase 4s linear infinite",
        "neon-flicker":  "neon-flicker 8s ease-in-out 4s infinite",
        "rise-fade":     "rise-fade 0.9s ease forwards",
        "particle-fall": "particle-fall linear infinite",
        "shimmer-holo":  "shimmer-holo 3s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
