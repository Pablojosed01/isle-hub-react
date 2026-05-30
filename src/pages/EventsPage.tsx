import { useState, useEffect } from "react";
import { Calendar, Clock, Loader2, ChevronRight, Zap, Trophy, Wrench, Star, Sparkles } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { eventsApi, type ServerEvent } from "@/lib/api";
import { cn } from "@/lib/utils";

const EVENT_META: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  season:      { icon: Star,     color: "#ffd700", label: "Season"       },
  event:       { icon: Sparkles, color: "#5aaa30", label: "Event"        },
  double_xp:   { icon: Zap,      color: "#00e5ff", label: "Double XP"    },
  tournament:  { icon: Trophy,   color: "#d4520a", label: "Tournament"   },
  maintenance: { icon: Wrench,   color: "#ff4444", label: "Maintenance"  },
  other:       { icon: Calendar, color: "#888",    label: "Other"        },
};

function useCountdown(target: string | null) {
  const [diff, setDiff] = useState(() => target ? new Date(target).getTime() - Date.now() : 0);
  useEffect(() => {
    if (!target) return;
    const id = setInterval(() => setDiff(new Date(target).getTime() - Date.now()), 1000);
    return () => clearInterval(id);
  }, [target]);
  return diff;
}

function CountdownDisplay({ target, color }: { target: string; color: string }) {
  const diff = useCountdown(target);
  if (diff <= 0) return <span style={{ color: "#5aaa30" }}>Active now</span>;

  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);

  return (
    <span className="font-mono tabular-nums" style={{ color }}>
      {d > 0 && `${d}d `}{String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
    </span>
  );
}

function TimeUntilEnd({ target, color }: { target: string; color: string }) {
  const diff = useCountdown(target);
  if (diff <= 0) return <span className="text-isle-text3">Ended</span>;
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);

  if (d > 0) return <span style={{ color }}>Ends in {d}d {h}h</span>;
  if (h > 0) return <span style={{ color }}>Ends in {h}h {m}m</span>;
  return <span style={{ color: "#ff6b00" }}>Ends in {m}m</span>;
}

function EventCard({ event }: { event: ServerEvent }) {
  const meta   = EVENT_META[event.type] ?? EVENT_META.other;
  const Icon   = meta.icon;
  const color  = meta.color;
  const now    = Date.now();
  const starts = new Date(event.starts_at).getTime();
  const ends   = event.ends_at ? new Date(event.ends_at).getTime() : null;
  const ongoing = starts <= now && (!ends || ends > now);
  const upcoming = starts > now;
  const past   = ends !== null && ends <= now;

  return (
    <div className="relative overflow-hidden transition-all duration-300 hover:-translate-y-1 group"
      style={{
        clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)",
        background: ongoing
          ? `linear-gradient(135deg, ${color}10 0%, rgba(6,9,4,0.95) 60%)`
          : "rgba(255,255,255,0.02)",
        border: `1px solid ${ongoing ? color + "35" : "rgba(255,255,255,0.08)"}`,
        boxShadow: ongoing ? `0 0 24px ${color}12` : "none",
        opacity: past ? 0.5 : 1,
      }}>
      {ongoing && (
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: `linear-gradient(90deg, ${color} 0%, ${color}40 50%, transparent 100%)`, boxShadow: `0 0 8px ${color}` }} />
      )}

      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center mt-0.5"
            style={{ background: `${color}12`, border: `1px solid ${color}25` }}>
            <Icon size={18} style={{ color }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3 flex-wrap mb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[0.58rem] tracking-[2px] uppercase px-1.5 py-0.5"
                  style={{ background: `${color}12`, color, border: `1px solid ${color}22` }}>
                  {meta.label}
                </span>
                {ongoing && (
                  <span className="font-mono text-[0.55rem] tracking-[2px] uppercase px-1.5 py-0.5 animate-pulse"
                    style={{ background: "rgba(90,170,48,0.15)", color: "#5aaa30", border: "1px solid rgba(90,170,48,0.3)" }}>
                    ● LIVE
                  </span>
                )}
                {past && (
                  <span className="font-mono text-[0.55rem] tracking-[1px] uppercase px-1.5 py-0.5"
                    style={{ background: "rgba(255,255,255,0.04)", color: "#555" }}>ENDED</span>
                )}
              </div>
            </div>
            <h3 className="font-heading text-[1.1rem] tracking-[2px] uppercase mb-1" style={{ color: ongoing ? color : "var(--text-1)" }}>
              {event.title}
            </h3>
            {event.description && (
              <p className="font-mono text-[0.75rem] text-isle-text2 leading-relaxed mb-3">
                {event.description}
              </p>
            )}

            <div className="flex items-center gap-4 flex-wrap mt-2">
              <div className="flex items-center gap-1.5 font-mono text-[0.67rem] text-isle-text3">
                <Clock size={10} />
                {new Date(event.starts_at).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
              </div>
              {event.ends_at && (
                <div className="flex items-center gap-1.5 font-mono text-[0.67rem] text-isle-text3">
                  <ChevronRight size={10} />
                  {new Date(event.ends_at).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </div>
              )}
            </div>

            <div className="mt-3 pt-3 font-mono text-[0.72rem]" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              {ongoing && event.ends_at && <TimeUntilEnd target={event.ends_at} color={color} />}
              {upcoming && (
                <span className="text-isle-text3">
                  Starts in <CountdownDisplay target={event.starts_at} color={color} />
                </span>
              )}
              {past && <span className="text-isle-text3">This event has ended</span>}
              {ongoing && !event.ends_at && <span style={{ color }}>Ongoing — no end date</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EventsPage() {
  const [events,  setEvents]  = useState<ServerEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    eventsApi.list()
      .then(setEvents)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const now      = Date.now();
  const live     = events.filter(e => new Date(e.starts_at).getTime() <= now && (!e.ends_at || new Date(e.ends_at).getTime() > now));
  const upcoming = events.filter(e => new Date(e.starts_at).getTime() > now);
  const past     = events.filter(e => e.ends_at && new Date(e.ends_at).getTime() <= now);

  return (
    <AppLayout>
      {/* Header */}
      <div className="relative mb-8 overflow-hidden px-7 py-6"
        style={{
          clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
          background: "linear-gradient(125deg, rgba(255,215,0,0.07) 0%, rgba(6,9,4,0.92) 60%)",
          border: "1px solid rgba(255,215,0,0.14)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg, #ffd700 0%, #f59e0b 20%, rgba(255,215,0,0.1) 60%, transparent 100%)", boxShadow: "0 0 14px rgba(255,215,0,0.35)" }} />
        <div>
          <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Server</p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Events & Seasons</h1>
          <p className="font-mono text-[0.75rem] text-isle-text3 mt-2">Current and upcoming server events, seasons, and special occasions.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 size={24} className="animate-spin text-isle-text3" />
        </div>
      ) : events.length === 0 ? (
        <div className="py-24 flex flex-col items-center justify-center text-center"
          style={{ border: "1px dashed rgba(255,255,255,0.08)" }}>
          <Calendar size={32} className="mb-4 opacity-20 text-isle-text3" />
          <p className="font-heading text-[1.1rem] tracking-[3px] uppercase text-isle-text3 mb-2">No events right now</p>
          <p className="font-mono text-[0.75rem] text-isle-text3 opacity-60">Check back soon for upcoming server events and seasons.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {live.length > 0 && (
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: "#5aaa30" }} />
                <h2 className="font-mono text-[0.72rem] tracking-[4px] uppercase" style={{ color: "#5aaa30" }}>Happening Now</h2>
              </div>
              <div className="flex flex-col gap-4">
                {live.map(e => <EventCard key={e.id} event={e} />)}
              </div>
            </section>
          )}

          {upcoming.length > 0 && (
            <section>
              <div className="flex items-center gap-3 mb-4">
                <Clock size={12} style={{ color: "#00e5ff" }} />
                <h2 className="font-mono text-[0.72rem] tracking-[4px] uppercase" style={{ color: "#00e5ff" }}>Upcoming</h2>
              </div>
              <div className="flex flex-col gap-4">
                {upcoming.map(e => <EventCard key={e.id} event={e} />)}
              </div>
            </section>
          )}

          {past.length > 0 && (
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-2 h-2" style={{ background: "#444" }} />
                <h2 className="font-mono text-[0.72rem] tracking-[4px] uppercase text-isle-text3">Past Events</h2>
              </div>
              <div className="flex flex-col gap-3">
                {past.map(e => <EventCard key={e.id} event={e} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </AppLayout>
  );
}
