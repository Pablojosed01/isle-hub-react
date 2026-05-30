import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Shield, Crown, Users, Calendar, Loader2 } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { api } from "@/lib/api";

const TIER_COLOR: Record<string, string> = {
  none: "#555", lone_survivor: "#4ade80", pack_hunter: "#fb923c", alpha: "#f43f5e", one_above_all: "#ffd700",
};

interface PackMember {
  user_id: string; role: string; joined_at: string;
  user: { id: string; username: string; avatar_url: string | null; patreon_tier: string };
}
interface Pack {
  id: string; name: string; tag: string; description: string; created_at: string;
  leader: { id: string; username: string; avatar_url: string | null; patreon_tier: string };
  pack_members: PackMember[];
}

function MemberAvatar({ name, avatar, color, size = 9 }: { name: string; avatar: string | null; color: string; size?: number }) {
  const cls = `w-${size} h-${size} flex-shrink-0 object-cover`;
  if (avatar) return <img src={avatar} alt={name} className={cls} style={{ clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)", border: `1px solid ${color}30` }} />;
  return (
    <div className={`w-${size} h-${size} flex-shrink-0 flex items-center justify-center font-heading text-sm`}
      style={{ background: `${color}15`, border: `1px solid ${color}30`, clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)", color }}>
      {name[0].toUpperCase()}
    </div>
  );
}

function timeAgo(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d < 1) return "Today";
  if (d === 1) return "Yesterday";
  if (d < 30) return `${d} days ago`;
  if (d < 365) return `${Math.floor(d / 30)}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
}

export default function PackProfilePage() {
  const { packId } = useParams<{ packId: string }>();
  const [pack, setPack] = useState<Pack | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!packId) return;
    document.title = "Pack | The Pit";
    api.get<Pack>(`/packs/${packId}`)
      .then(p => {
        setPack(p);
        document.title = `[${p.tag}] ${p.name} | The Pit`;
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [packId]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-32">
          <Loader2 size={24} className="animate-spin text-isle-text3" />
        </div>
      </AppLayout>
    );
  }

  if (notFound || !pack) {
    return (
      <AppLayout>
        <div className="max-w-2xl">
          <Link to="/packs" className="flex items-center gap-2 font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-text3 hover:text-isle-green transition-colors mb-8">
            <ArrowLeft size={11} /> Back to Packs
          </Link>
          <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3 py-20 text-center">Pack not found.</p>
        </div>
      </AppLayout>
    );
  }

  const leaderColor = TIER_COLOR[pack.leader.patreon_tier ?? "none"];
  const sortedMembers = [...pack.pack_members].sort((a, b) => {
    const order = { leader: 0, officer: 1, member: 2 };
    return (order[a.role as keyof typeof order] ?? 3) - (order[b.role as keyof typeof order] ?? 3);
  });

  return (
    <AppLayout>
      <div className="max-w-4xl">
        <Link to="/packs" className="flex items-center gap-2 font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-text3 hover:text-isle-green transition-colors mb-8">
          <ArrowLeft size={11} /> All Packs
        </Link>

        {/* Pack header */}
        <div className="relative mb-8 overflow-hidden px-7 py-7"
          style={{
            clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,0 100%)",
            background: "linear-gradient(125deg, rgba(90,170,48,0.08) 0%, rgba(6,9,4,0.92) 60%)",
            border: "1px solid rgba(90,170,48,0.15)",
          }}>
          <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
            background: "linear-gradient(90deg, #5aaa30 0%, #7acc44 20%, rgba(90,170,48,0.12) 60%, transparent 100%)",
            boxShadow: "0 0 14px rgba(90,170,48,0.38)",
          }} />

          <div className="flex items-start gap-6 flex-wrap">
            {/* Tag badge */}
            <div className="w-20 h-20 flex items-center justify-center flex-shrink-0"
              style={{
                background: "rgba(90,170,48,0.1)",
                border: "1px solid rgba(90,170,48,0.3)",
                clipPath: "polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)",
              }}>
              <span className="font-heading text-[1.1rem] tracking-[2px] text-isle-green">[{pack.tag}]</span>
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-mono text-[0.65rem] tracking-[4px] uppercase text-isle-text3 mb-1">// Pack</p>
              <h1 className="font-heading text-[clamp(1.6rem,4vw,2.4rem)] tracking-[3px] uppercase text-isle-text1 leading-none mb-2">
                {pack.name}
              </h1>
              {pack.description && (
                <p className="font-mono text-[0.84rem] text-isle-text2 leading-relaxed mb-4 max-w-xl">
                  {pack.description}
                </p>
              )}

              <div className="flex items-center gap-5 flex-wrap">
                <div className="flex items-center gap-2">
                  <Users size={12} className="text-isle-text3" />
                  <span className="font-mono text-[0.72rem] text-isle-text2">{pack.pack_members.length} member{pack.pack_members.length !== 1 ? "s" : ""}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar size={12} className="text-isle-text3" />
                  <span className="font-mono text-[0.72rem] text-isle-text2">Founded {timeAgo(pack.created_at)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Leader card */}
          <div className="clip-card p-6" style={{ background: "rgba(90,170,48,0.03)", border: "1px solid rgba(90,170,48,0.12)" }}>
            <div className="flex items-center gap-2 mb-4">
              <Crown size={13} style={{ color: "#5aaa30" }} />
              <p className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-green">Leader</p>
            </div>
            <Link to={`/profile/${pack.leader.username}`} className="flex items-center gap-3 group">
              <MemberAvatar name={pack.leader.username} avatar={pack.leader.avatar_url} color={leaderColor} size={12} />
              <div className="min-w-0">
                <p className="font-mono text-[0.9rem] font-bold text-isle-text1 group-hover:text-isle-green transition-colors truncate">
                  {pack.leader.username}
                </p>
                {pack.leader.patreon_tier !== "none" && (
                  <p className="font-mono text-[0.62rem] tracking-[1.5px] uppercase mt-0.5" style={{ color: leaderColor }}>
                    {pack.leader.patreon_tier.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}
                  </p>
                )}
              </div>
            </Link>
          </div>

          {/* Stats */}
          <div className="clip-card p-6" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <p className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-text3 mb-4">Stats</p>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[0.75rem] text-isle-text3">Members</span>
                <span className="font-mono text-[0.9rem] font-bold text-isle-text1">{pack.pack_members.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[0.75rem] text-isle-text3">Tag</span>
                <span className="font-mono text-[0.9rem] font-bold text-isle-green">[{pack.tag}]</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[0.75rem] text-isle-text3">Founded</span>
                <span className="font-mono text-[0.75rem] text-isle-text2">{new Date(pack.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>
              </div>
            </div>
          </div>

          {/* Recruitment */}
          <div className="clip-card p-6 flex flex-col justify-between" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <p className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-text3 mb-4">Roster</p>
            <div className="flex -space-x-2 mb-4">
              {sortedMembers.slice(0, 8).map(m => (
                <div key={m.user_id} title={m.user.username} className="w-8 h-8 flex-shrink-0 rounded-sm overflow-hidden" style={{ border: `1px solid ${TIER_COLOR[m.user.patreon_tier]}30` }}>
                  {m.user.avatar_url
                    ? <img src={m.user.avatar_url} alt={m.user.username} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center font-heading text-xs" style={{ background: `${TIER_COLOR[m.user.patreon_tier]}15`, color: TIER_COLOR[m.user.patreon_tier] }}>{m.user.username[0]}</div>
                  }
                </div>
              ))}
              {sortedMembers.length > 8 && (
                <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center font-mono text-[0.6rem]" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                  +{sortedMembers.length - 8}
                </div>
              )}
            </div>
            <p className="font-mono text-[0.69rem] text-isle-text3">{sortedMembers.length} / 20 slots filled</p>
          </div>
        </div>

        {/* Member list */}
        <div className="mt-6 clip-card" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="px-6 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="flex items-center gap-2">
              <Shield size={13} className="text-isle-text3" />
              <p className="font-mono text-[0.78rem] tracking-[3px] uppercase text-isle-text2">Members</p>
            </div>
          </div>
          <div className="divide-y" style={{ borderColor: "rgba(255,255,255,0.04)" }}>
            {sortedMembers.map((m) => {
              const color = TIER_COLOR[m.user.patreon_tier ?? "none"];
              const isLeader = m.role === "leader";
              const isOfficer = m.role === "officer";
              return (
                <div key={m.user_id} className="flex items-center gap-4 px-6 py-3.5 hover:bg-white/[0.02] transition-colors">
                  <MemberAvatar name={m.user.username} avatar={m.user.avatar_url} color={color} />
                  <div className="flex-1 min-w-0">
                    <Link to={`/profile/${m.user.username}`}
                      className="font-mono text-[0.84rem] font-bold text-isle-text1 hover:text-isle-green transition-colors truncate block">
                      {m.user.username}
                    </Link>
                    {m.user.patreon_tier !== "none" && (
                      <p className="font-mono text-[0.62rem] tracking-[1.5px] uppercase mt-0.5" style={{ color }}>
                        {m.user.patreon_tier.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="font-mono text-[0.6rem] tracking-[1.5px] uppercase px-2 py-0.5"
                      style={{
                        background: isLeader ? "rgba(90,170,48,0.1)" : isOfficer ? "rgba(212,82,10,0.08)" : "rgba(255,255,255,0.04)",
                        color: isLeader ? "#5aaa30" : isOfficer ? "#d4520a" : "rgba(255,255,255,0.3)",
                        border: `1px solid ${isLeader ? "rgba(90,170,48,0.25)" : isOfficer ? "rgba(212,82,10,0.2)" : "rgba(255,255,255,0.07)"}`,
                      }}>
                      {isLeader ? <><Crown size={8} style={{ display: "inline", marginRight: 3 }} /></> : null}{m.role}
                    </span>
                    <span className="font-mono text-[0.62rem] text-isle-text3">{timeAgo(m.joined_at)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
