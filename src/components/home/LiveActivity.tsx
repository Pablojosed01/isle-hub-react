import { useEffect, useState } from "react";
import { ShoppingBag, UserPlus, Shield, Activity } from "lucide-react";
import { activityApi, type ActivityEvent } from "@/lib/api";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { cn } from "@/lib/utils";

const RARITY_COLOR: Record<string, string> = {
  common: "#aaa", rare: "#00e5ff", legendary: "#ffd700",
};

function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function EventRow({ event, delay }: { event: ActivityEvent; delay: number }) {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();

  let icon: React.ReactNode;
  let label: React.ReactNode;
  let accent = "#5aaa30";

  if (event.type === "sale") {
    const color = RARITY_COLOR[event.data.rarity] ?? "#aaa";
    accent = color;
    icon = <ShoppingBag size={13} style={{ color }} />;
    label = (
      <span className="font-mono text-[0.78rem] text-isle-text2">
        <span className="font-bold" style={{ color }}>{event.data.species}</span>
        {" "}
        <span className="text-isle-text3 text-[0.68rem]">({event.data.rarity})</span>
        {" "}sold for{" "}
        <span className="font-bold text-isle-green">{event.data.price?.toLocaleString()}</span>
        {" "}frags by <span className="text-isle-text1">{event.data.seller}</span>
      </span>
    );
  } else if (event.type === "join") {
    accent = "#d4520a";
    icon = <UserPlus size={13} style={{ color: "#d4520a" }} />;
    label = (
      <span className="font-mono text-[0.78rem] text-isle-text2">
        <span className="font-bold text-isle-text1">{event.data.username}</span>
        {" "}joined The Pit
      </span>
    );
  } else {
    accent = "#00e5ff";
    icon = <Shield size={13} style={{ color: "#00e5ff" }} />;
    label = (
      <span className="font-mono text-[0.78rem] text-isle-text2">
        Pack{" "}
        <span className="font-bold" style={{ color: "#00e5ff" }}>[{event.data.tag}] {event.data.name}</span>
        {" "}founded by <span className="text-isle-text1">{event.data.leader}</span>
      </span>
    );
  }

  return (
    <div
      ref={ref}
      className={cn("reveal-hidden", visible && "reveal-visible")}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <div
        className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white/[0.02]"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
      >
        <div
          className="w-7 h-7 flex items-center justify-center flex-shrink-0"
          style={{ background: `${accent}12`, border: `1px solid ${accent}22` }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">{label}</div>
        <span className="font-mono text-[0.62rem] text-isle-text3 flex-shrink-0 opacity-50">
          {timeAgo(event.created_at)}
        </span>
      </div>
    </div>
  );
}

export default function LiveActivity() {
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const { ref, visible } = useScrollReveal<HTMLDivElement>();

  useEffect(() => {
    const load = () => activityApi.feed().then(setEvents).catch(() => {});
    load().finally(() => setLoading(false));
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, []);

  if (!loading && events.length === 0) return null;

  return (
    <section className="relative py-16 sm:py-24 px-4 sm:px-8 overflow-hidden" style={{
      background: "linear-gradient(180deg, rgba(6,6,6,1) 0%, rgba(8,8,8,1) 100%)",
    }}>
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(rgba(90,170,48,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(90,170,48,0.025) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }} />

      <div className="max-w-screen-xl mx-auto relative z-10">
        <div ref={ref} className={cn("reveal-hidden mb-10", visible && "reveal-visible")}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-2 h-2 rounded-full bg-isle-green" style={{ animation: "pulse-dot 2s ease-in-out infinite" }} />
            <p className="font-mono text-[0.65rem] tracking-[5px] uppercase text-isle-green">// Live</p>
          </div>
          <h2 className="font-heading leading-none tracking-[2px] uppercase mb-3" style={{ fontSize: "clamp(2.2rem, 5vw, 4rem)" }}>
            Server <span style={{ color: "#5aaa30" }}>Activity</span>
          </h2>
          <p className="font-mono text-[0.84rem] text-isle-text3 max-w-md leading-relaxed">
            Real-time events from The Pit — trades, new survivors, and pack formations.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 items-start">
          {/* Feed */}
          <div style={{
            background: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(255,255,255,0.07)",
            clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)",
          }}>
            {/* Header */}
            <div className="flex items-center gap-2 px-5 py-3.5" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <Activity size={13} className="text-isle-green" />
              <p className="font-mono text-[0.72rem] tracking-[3px] uppercase text-isle-text2">Recent Events</p>
              <div className="ml-auto flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-isle-green" style={{ animation: "pulse-dot 2s ease-in-out infinite" }} />
                <span className="font-mono text-[0.59rem] tracking-[2px] uppercase text-isle-green">Live</span>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-2 h-2 rounded-full bg-isle-green animate-pulse" />
              </div>
            ) : (
              <div>
                {events.map((e, i) => (
                  <EventRow key={e.id} event={e} delay={i * 40} />
                ))}
              </div>
            )}
          </div>

          {/* Stats sidebar */}
          <div className="flex flex-col gap-4">
            {[
              { type: "sale",  label: "Market Trades",   icon: ShoppingBag, color: "#ffd700" },
              { type: "join",  label: "New Survivors",    icon: UserPlus,    color: "#d4520a" },
              { type: "pack",  label: "Packs Formed",     icon: Shield,      color: "#00e5ff" },
            ].map(({ type, label, icon: Icon, color }) => {
              const count = events.filter(e => e.type === type).length;
              return (
                <div key={type} className={cn("px-6 py-5 flex items-center gap-4 reveal-hidden", visible && "reveal-visible")}
                  style={{
                    background: `${color}08`,
                    border: `1px solid ${color}20`,
                    clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)",
                  }}>
                  <div className="w-12 h-12 flex items-center justify-center flex-shrink-0"
                    style={{ background: `${color}12`, border: `1px solid ${color}30` }}>
                    <Icon size={20} style={{ color }} />
                  </div>
                  <div>
                    <p className="font-heading text-[2rem] leading-none" style={{ color }}>{count}</p>
                    <p className="font-mono text-[0.68rem] tracking-[2px] uppercase text-isle-text3 mt-0.5">
                      {label} <span className="opacity-50">in feed</span>
                    </p>
                  </div>
                </div>
              );
            })}

            <p className="font-mono text-[0.63rem] text-isle-text3 opacity-30 text-center mt-1">
              Showing most recent activity · Updates on page load
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
