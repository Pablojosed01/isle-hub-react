import { useEffect, useState } from "react";
import { Users, Gem } from "lucide-react";
import { useTrackerSocket } from "@/hooks/useTrackerSocket";
import { statsApi } from "@/lib/api";

export default function StatsBar() {
  const { state, wsOnline } = useTrackerSocket();
  const { rconConnected, playerCount } = state;
  const [totalFragments, setTotalFragments] = useState<number | null>(null);
  const [totalMembers, setTotalMembers] = useState<number | null>(null);

  useEffect(() => {
    statsApi.get().then(s => {
      setTotalFragments(s.totalFragments);
      setTotalMembers(s.totalMembers);
    }).catch(() => {});
  }, []);

  const live = wsOnline && rconConnected;

  const STATS = [
    {
      icon: Users,
      value: live ? playerCount.toLocaleString() : "—",
      label: "Players Online",
      isLive: true,
    },
    {
      icon: Users,
      value: totalMembers !== null ? totalMembers.toLocaleString() : "—",
      label: "Community Members",
      isLive: false,
    },
    {
      icon: Gem,
      value: totalFragments !== null
        ? totalFragments >= 1_000_000
          ? `${(totalFragments / 1_000_000).toFixed(1)}M`
          : totalFragments >= 1000
          ? `${(totalFragments / 1000).toFixed(0)}k`
          : totalFragments.toLocaleString()
        : "—",
      label: "Fossils in Circulation",
      isLive: false,
    },
  ];

  return (
    <div
      className="relative border-t border-isle-green/[0.08] border-chase overflow-hidden"
      style={{ background: "rgba(5,5,5,0.96)", backdropFilter: "blur(10px)" }}
    >
      <div className="flex flex-wrap">
        {STATS.map(({ icon: Icon, value, label, isLive }, i) => (
          <div
            key={label}
            className="flex-1 min-w-[140px] flex items-center gap-3 px-5 py-4 group relative overflow-hidden"
            style={{ borderRight: i < STATS.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}
          >
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
              style={{ background: "rgba(212,82,10,0.03)" }} />

            <div className="relative z-10 w-7 h-7 flex items-center justify-center flex-shrink-0"
              style={{ background: "rgba(212,82,10,0.08)", border: "1px solid rgba(212,82,10,0.18)" }}>
              <Icon size={13} className="text-isle-green" />
            </div>

            <div className="relative z-10 min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="font-mono text-[0.95rem] leading-none text-isle-green"
                  style={{
                    textShadow: "0 0 10px rgba(212,82,10,0.5)",
                    opacity: value === "—" ? 0.35 : 1,
                  }}
                >
                  {value}
                </span>
                {isLive && live && value !== "—" && (
                  <span
                    className="w-1 h-1 rounded-full bg-isle-green flex-shrink-0"
                    style={{ animation: "pulse-dot 1.4s ease-in-out infinite", boxShadow: "0 0 5px #d4520a" }}
                  />
                )}
                {isLive && !live && (
                  <span className="font-mono text-[0.5rem] tracking-[1.5px] uppercase opacity-25" style={{ color: "#d4520a" }}>
                    offline
                  </span>
                )}
              </div>
              <div className="font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 mt-0.5 truncate">
                {label}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
