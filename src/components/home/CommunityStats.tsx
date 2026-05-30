import { useEffect, useState } from "react";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { statsApi } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Stats { totalMembers: number; totalTrades: number; totalFragments: number }

function AnimatedCount({ value, color }: { value: number | null; color: string }) {
  const [displayed, setDisplayed] = useState<number | null>(null);

  useEffect(() => {
    if (value === null) return;
    let start = 0;
    const duration = 1200;
    const step = 16;
    const steps = Math.ceil(duration / step);
    const inc = value / steps;
    let cur = 0;
    const id = setInterval(() => {
      cur += inc;
      if (cur >= value) { setDisplayed(value); clearInterval(id); }
      else setDisplayed(Math.floor(cur));
    }, step);
    return () => clearInterval(id);
  }, [value]);

  if (displayed === null) {
    return (
      <div className="font-heading leading-none tracking-[2px]" style={{ fontSize: "clamp(2.6rem, 5vw, 4.4rem)", color, opacity: 0.5 }}>
        —
      </div>
    );
  }

  return (
    <div className="font-heading leading-none tracking-[2px]" style={{ fontSize: "clamp(2.6rem, 5vw, 4.4rem)", color }}>
      {displayed >= 1000 ? `${(displayed / 1000).toFixed(1)}k` : displayed.toString()}
    </div>
  );
}

const STAT_DEFS = [
  { id: "totalMembers",   label: "Community Members",       color: "#d4520a", glow: "rgba(212,82,10,0.5)"  },
  { id: "totalTrades",    label: "Trades Completed",        color: "#ffd700", glow: "rgba(255,215,0,0.5)"  },
  { id: "totalFragments", label: "Fossils in Circulation", color: "#ff6b00", glow: "rgba(255,107,0,0.5)"  },
] as const;

function StatCell({
  label, color, glow, active, value,
}: { label: string; color: string; glow: string; active: boolean; value: number | null }) {
  return (
    <div className="relative px-4 sm:px-6 py-8 sm:py-12 text-center overflow-hidden group flex flex-col items-center justify-center">
      <div className="absolute inset-0 pointer-events-none transition-opacity duration-1000"
        style={{ background: `radial-gradient(ellipse 70% 60% at 50% 100%, ${color}06 0%, transparent 70%)`, opacity: active ? 1 : 0 }} />
      <div className="absolute bottom-0 left-[12%] right-[12%] h-px transition-all duration-700 origin-center"
        style={{ background: color, boxShadow: `0 0 10px ${color}, 0 0 20px ${glow}`, transform: active ? "scaleX(1)" : "scaleX(0)" }} />
      <div className="absolute top-0 inset-x-0 h-px transition-opacity duration-700"
        style={{ background: `linear-gradient(90deg, transparent, ${color}30, transparent)`, opacity: active ? 1 : 0 }} />

      <AnimatedCount value={active ? value : null} color={color} />

      <div className="flex items-center justify-center gap-1.5 mt-2 mb-1">
        <div className="w-1 h-1 rounded-full" style={{ background: color, opacity: value !== null ? 0.8 : 0.4, animation: "pulse-dot 2s ease-in-out infinite" }} />
        <span className="font-mono text-[0.52rem] tracking-[2px] uppercase" style={{ color, opacity: value !== null ? 0.7 : 0.4 }}>
          {value !== null ? "Live" : "Sync"}
        </span>
      </div>

      <div className="font-mono text-[0.68rem] tracking-[3.5px] uppercase text-isle-text3 mt-1">{label}</div>
    </div>
  );
}

export default function CommunityStats() {
  const { ref, visible } = useScrollReveal<HTMLDivElement>({ threshold: 0.25 });
  const headerRef = useScrollReveal<HTMLDivElement>();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    statsApi.get().then(setStats).catch(() => {});
  }, []);

  const values: Record<string, number | null> = {
    totalMembers:   stats?.totalMembers   ?? null,
    totalTrades:    stats?.totalTrades    ?? null,
    totalFragments: stats?.totalFragments ?? null,
  };

  return (
    <section id="community" className="relative py-12 sm:py-24 px-4 sm:px-8 overflow-hidden jungle-top">
      <div className="absolute inset-0 pointer-events-none" style={{
        background: `
          radial-gradient(ellipse 50% 70% at 50% 50%, rgba(212,82,10,0.03) 0%, transparent 65%),
          linear-gradient(180deg, rgba(7,7,7,1) 0%, rgba(10,10,10,1) 100%)
        `,
      }} />

      <div className="max-w-screen-xl mx-auto relative z-10">
        <div ref={headerRef.ref} className={cn("text-center reveal-hidden mb-8 sm:mb-14", headerRef.visible && "reveal-visible")}>
          <h2 className="font-heading leading-[0.88] tracking-[2px] uppercase" style={{ fontSize: "clamp(2.8rem, 6vw, 5.5rem)" }}>
            The Herd<br />
            <span style={{ color: "#d4520a" }}>Grows Stronger</span>
          </h2>
          <div className="flex items-center justify-center gap-3 mt-4">
            <div className="h-px w-8" style={{ background: "#d4520a" }} />
            <span className="font-mono text-[0.65rem] tracking-[4px] uppercase text-isle-text3">Live from the server</span>
          </div>
        </div>

        <div ref={ref} className={cn("grid grid-cols-1 sm:grid-cols-3 reveal-hidden", visible && "reveal-visible")}
          style={{ border: "1px solid rgba(255,255,255,0.05)", background: "rgba(255,255,255,0.012)" }}>
          {STAT_DEFS.map(({ id, label, color, glow }, i) => (
            <div key={id} style={{
              borderRight: i < STAT_DEFS.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
              borderBottom: "none",
            }}>
              <StatCell label={label} color={color} glow={glow} active={visible} value={values[id] ?? null} />
            </div>
          ))}
        </div>

        <p className="font-mono text-[0.6rem] text-isle-text3 text-center mt-5 opacity-40 tracking-wide">
          Member count and trade data refresh automatically
        </p>
      </div>
    </section>
  );
}
