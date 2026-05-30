import { useState, useEffect, useRef } from "react";
import { Shield, Plus, LogOut, Trash2, Users, Crown, Loader2, X, Search, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import { useAuthStore } from "@/stores/authStore";
import { api } from "@/lib/api";
import ConfirmModal from "@/components/ui/ConfirmModal";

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
  myRole?: string;
}

function Avatar({ name, avatar, color, size = 8 }: { name: string; avatar: string | null; color: string; size?: number }) {
  const cls = `w-${size} h-${size} rounded-sm flex-shrink-0`;
  if (avatar) return <img src={avatar} alt={name} className={`${cls} object-cover`} style={{ border: `1px solid ${color}30` }} />;
  return (
    <div className={`${cls} flex items-center justify-center font-heading text-sm`}
      style={{ background: `${color}15`, border: `1px solid ${color}30`, color }}>
      {name[0].toUpperCase()}
    </div>
  );
}

function CreatePackModal({ onClose, onCreate }: { onClose: () => void; onCreate: (p: Pack) => void }) {
  const [name, setName]   = useState("");
  const [tag, setTag]     = useState("");
  const [desc, setDesc]   = useState("");
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const pack = await api.post<Pack>("/packs", { name, tag, description: desc });
      toast.success(`Pack [${pack.tag}] ${pack.name} created!`);
      onCreate(pack);
      onClose();
    } catch (err: any) {
      const map: Record<string, string> = {
        already_in_pack: "You're already in a pack.",
        name_or_tag_taken: "Name or tag already taken.",
        name_and_tag_required: "Name and tag are required.",
        tag_must_be_2_to_5_chars: "Tag must be 2-5 characters.",
        name_too_long: "Name must be under 32 characters.",
      };
      toast.error(map[err?.message] ?? "Failed to create pack.");
    }
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm p-8"
        style={{ clipPath: "polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,0 100%)", background: "#0f0f0f", border: "1px solid rgba(90,170,48,0.3)" }}>
        <button onClick={onClose} className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1"><X size={15} /></button>
        <p className="font-mono text-[0.65rem] tracking-[5px] uppercase text-isle-text3 mb-1">// Create</p>
        <p className="font-heading text-[1.2rem] tracking-[3px] uppercase text-isle-text1 mb-6">New Pack</p>
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div>
            <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Pack Name</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Apex Predators" maxLength={32}
              className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.9rem] text-isle-text1 outline-none focus:border-isle-green/40"
              style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
          </div>
          <div>
            <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Tag <span className="opacity-50">(2-5 chars)</span></label>
            <input value={tag} onChange={e => setTag(e.target.value.toUpperCase())} placeholder="APEX" maxLength={5}
              className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.9rem] text-isle-text1 outline-none focus:border-isle-green/40"
              style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
          </div>
          <div>
            <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Description <span className="opacity-50">(optional)</span></label>
            <textarea value={desc} onChange={e => setDesc(e.target.value.slice(0, 200))} rows={2} placeholder="About your pack..."
              className="w-full bg-isle-bg3 border border-white/10 px-3 py-2 font-mono text-[0.85rem] text-isle-text1 outline-none focus:border-isle-green/40 resize-none"
              style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
          </div>
          <button type="submit" disabled={saving || !name.trim() || tag.length < 2}
            className="mt-2 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black bg-isle-green clip-btn hover:brightness-110 disabled:opacity-40 flex items-center justify-center gap-2">
            {saving && <Loader2 size={12} className="animate-spin" />}
            {saving ? "Creating..." : "Create Pack"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function PacksPage() {
  const { user } = useAuthStore();
  const [myPack, setMyPack]   = useState<Pack | null | undefined>(undefined);
  const [allPacks, setAllPacks] = useState<Pack[]>([]);
  const [loading, setLoading]   = useState(true);
  const [leaderboard, setLeaderboard] = useState<{ id: string; name: string; tag: string; leader: { username: string; avatar_url: string | null; patreon_tier: string }; memberCount: number }[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [actionId, setActionId]     = useState<string | null>(null);
  const [search, setSearch]         = useState("");
  const [searching, setSearching]   = useState(false);
  const searchTimerRef              = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [confirmLeave, setConfirmLeave]   = useState(false);
  const [confirmDisband, setConfirmDisband] = useState(false);
  const [confirmKick, setConfirmKick]     = useState<{ id: string; username: string } | null>(null);

  useEffect(() => { document.title = "Packs | The Pit"; }, []);

  useEffect(() => {
    Promise.all([
      api.get<Pack | null>("/packs/me").catch(() => null),
      api.get<Pack[]>("/packs").catch(() => []),
      api.get<typeof leaderboard>("/packs/leaderboard").catch(() => []),
    ]).then(([mine, all, lb]) => {
      setMyPack(mine);
      setAllPacks(all);
      setLeaderboard(lb);
    }).finally(() => setLoading(false));
  }, []);

  function handleSearchChange(val: string) {
    setSearch(val);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await api.get<Pack[]>(`/packs${val.trim() ? `?q=${encodeURIComponent(val.trim())}` : ""}`);
        setAllPacks(results);
      } catch {}
      setSearching(false);
    }, 300);
  }

  async function handleLeave() {
    if (!myPack) return;
    setConfirmLeave(false);
    setActionId("leave");
    try {
      await api.delete(`/packs/${myPack.id}/leave`);
      toast("Left the pack.");
      setMyPack(null);
    } catch (err: any) {
      toast.error(err?.message === "leader_cannot_leave_disband_instead" ? "You're the leader — disband the pack instead." : "Failed to leave.");
    }
    setActionId(null);
  }

  async function handleDisband() {
    if (!myPack) return;
    setConfirmDisband(false);
    setActionId("disband");
    try {
      await api.delete(`/packs/${myPack.id}`);
      toast("Pack disbanded.");
      setMyPack(null);
      setAllPacks(prev => prev.filter(p => p.id !== myPack.id));
    } catch { toast.error("Failed to disband."); }
    setActionId(null);
  }

  async function handleKick() {
    if (!myPack || !confirmKick) return;
    const { id: memberId, username } = confirmKick;
    setConfirmKick(null);
    setActionId(memberId);
    try {
      await api.delete(`/packs/${myPack.id}/members/${memberId}`);
      toast(`${username} kicked from pack.`);
      setMyPack(prev => prev ? { ...prev, pack_members: prev.pack_members.filter(m => m.user_id !== memberId) } : prev);
    } catch { toast.error("Failed to kick member."); }
    setActionId(null);
  }

  async function handleJoin(packId: string, packName: string) {
    if (myPack) { toast.error("Leave your current pack first."); return; }
    setActionId(packId);
    try {
      await api.post(`/packs/${packId}/join`);
      toast.success(`Joined ${packName}!`);
      const updated = await api.get<Pack | null>("/packs/me").catch(() => null);
      setMyPack(updated);
    } catch (err: any) {
      const map: Record<string, string> = { already_in_pack: "Already in a pack.", pack_not_found: "Pack not found." };
      toast.error(map[err?.message] ?? "Failed to join.");
    }
    setActionId(null);
  }

  const isLeader = myPack?.myRole === "leader";

  return (
    <AppLayout>
      {showCreate && <CreatePackModal onClose={() => setShowCreate(false)} onCreate={p => { setMyPack({ ...p, myRole: "leader", pack_members: [] }); setAllPacks(prev => [p, ...prev]); }} />}
      {confirmLeave && (
        <ConfirmModal
          title="Leave Pack"
          description={`Leave [${myPack?.tag}] ${myPack?.name}? You'll need to be invited back to rejoin.`}
          confirmLabel="Leave Pack"
          loading={actionId === "leave"}
          onConfirm={handleLeave}
          onCancel={() => setConfirmLeave(false)}
        />
      )}
      {confirmDisband && (
        <ConfirmModal
          title="Disband Pack"
          description={`Permanently disband [${myPack?.tag}] ${myPack?.name}? All members will be removed and this cannot be undone.`}
          confirmLabel="Disband"
          loading={actionId === "disband"}
          onConfirm={handleDisband}
          onCancel={() => setConfirmDisband(false)}
        />
      )}
      {confirmKick && (
        <ConfirmModal
          title="Kick Member"
          description={`Remove ${confirmKick.username} from the pack? They can rejoin if the pack is open.`}
          confirmLabel="Kick"
          loading={actionId === confirmKick.id}
          onConfirm={handleKick}
          onCancel={() => setConfirmKick(null)}
        />
      )}

      {/* Header */}
      <div className="relative mb-8 overflow-hidden flex items-end justify-between flex-wrap gap-4 px-7 py-6" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(0,229,255,0.07) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(0,229,255,0.14)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #00e5ff 0%, #33eeff 20%, rgba(0,229,255,0.12) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(0,229,255,0.35)",
        }} />
        <div>
          <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Social</p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Packs</h1>
        </div>
        {!myPack && (
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase font-bold text-black bg-isle-green clip-btn hover:brightness-110">
            <Plus size={13} /> Create Pack
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 size={24} className="animate-spin text-isle-text3" /></div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* My Pack */}
          <div className="lg:col-span-1">
            <p className="font-mono text-[0.65rem] tracking-[4px] uppercase mb-3" style={{ color: "rgba(255,255,255,0.22)" }}>Your Pack</p>
            {!myPack ? (
              <div className="p-6 flex flex-col items-center gap-4 text-center" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <Shield size={32} className="text-isle-text3 opacity-20" />
                <p className="font-mono text-[0.75rem] tracking-[2px] uppercase text-isle-text3 opacity-50">Not in a pack</p>
                <button onClick={() => setShowCreate(true)}
                  className="flex items-center gap-2 px-4 py-2 font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-green border border-isle-green/30 hover:bg-isle-green/5 transition-colors">
                  <Plus size={11} /> Create Pack
                </button>
              </div>
            ) : (
              <div style={{ background: "rgba(0,229,255,0.03)", border: "1px solid rgba(0,229,255,0.15)" }}>
                {/* Pack header */}
                <div className="p-5" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="px-2 py-1 font-mono text-[0.75rem] font-bold tracking-[2px]"
                      style={{ background: "rgba(0,229,255,0.1)", border: "1px solid rgba(0,229,255,0.3)", color: "#00e5ff" }}>
                      [{myPack.tag}]
                    </div>
                    {isLeader && <Crown size={13} style={{ color: "#ffd700" }} />}
                  </div>
                  <p className="font-mono text-[0.95rem] font-bold text-isle-text1 mb-1">{myPack.name}</p>
                  {myPack.description && (
                    <p className="font-mono text-[0.72rem] text-isle-text3 leading-relaxed">{myPack.description}</p>
                  )}
                </div>

                {/* Members */}
                <div className="p-4 flex flex-col gap-2">
                  <p className="font-mono text-[0.65rem] tracking-[3px] uppercase text-isle-text3 mb-2">
                    <Users size={10} className="inline mr-1" />{myPack.pack_members.length} member{myPack.pack_members.length !== 1 ? "s" : ""}
                  </p>
                  {myPack.pack_members.map(m => {
                    const color = TIER_COLOR[m.user?.patreon_tier] ?? "#555";
                    return (
                      <div key={m.user_id} className="flex items-center gap-2.5">
                        <Avatar name={m.user?.username ?? "?"} avatar={m.user?.avatar_url ?? null} color={color} size={7} />
                        <div className="flex-1 min-w-0">
                          <Link to={`/profile/${m.user?.username}`}
                            className="font-mono text-[0.8rem] text-isle-text1 hover:text-isle-green transition-colors truncate block">
                            {m.user?.username}
                          </Link>
                          <p className="font-mono text-[0.6rem] text-isle-text3 capitalize">{m.role}</p>
                        </div>
                        {isLeader && m.role !== "leader" && (
                          <button onClick={() => setConfirmKick({ id: m.user_id, username: m.user?.username })}
                            disabled={actionId === m.user_id}
                            className="p-1 text-isle-text3 hover:text-isle-red transition-colors disabled:opacity-40">
                            {actionId === m.user_id ? <Loader2 size={11} className="animate-spin" /> : <X size={11} />}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Actions */}
                <div className="px-4 pb-4 flex gap-2 flex-wrap">
                  <Link to={`/packs/${myPack.id}`}
                    className="flex items-center gap-1.5 px-3 py-2 font-mono text-[0.69rem] tracking-[1px] uppercase text-isle-text3 border border-white/10 hover:text-isle-text1 hover:border-white/20 transition-colors">
                    View Profile
                  </Link>
                  {isLeader ? (
                    <button onClick={() => setConfirmDisband(true)} disabled={actionId === "disband"}
                      className="flex items-center gap-1.5 px-3 py-2 font-mono text-[0.69rem] tracking-[1px] uppercase text-isle-red border border-isle-red/20 hover:bg-isle-red/5 transition-colors disabled:opacity-40">
                      {actionId === "disband" ? <Loader2 size={10} className="animate-spin" /> : <Trash2 size={10} />}
                      Disband
                    </button>
                  ) : (
                    <button onClick={() => setConfirmLeave(true)} disabled={actionId === "leave"}
                      className="flex items-center gap-1.5 px-3 py-2 font-mono text-[0.69rem] tracking-[1px] uppercase text-isle-text3 border border-white/10 hover:border-white/20 transition-colors disabled:opacity-40">
                      {actionId === "leave" ? <Loader2 size={10} className="animate-spin" /> : <LogOut size={10} />}
                      Leave Pack
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* All packs */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-3 gap-3">
              <p className="font-mono text-[0.65rem] tracking-[4px] uppercase flex-shrink-0" style={{ color: "rgba(255,255,255,0.22)" }}>
                All Packs <span className="ml-1" style={{ color: "#00e5ff" }}>{allPacks.length}</span>
              </p>
              <div className="relative flex-1 max-w-xs">
                <Search size={11} className="absolute left-3 top-1/2 -translate-y-1/2 text-isle-text3" />
                <input
                  value={search}
                  onChange={e => handleSearchChange(e.target.value)}
                  placeholder="Search by name or tag..."
                  className="w-full bg-isle-bg3 border border-white/10 pl-8 pr-3 py-2 font-mono text-[0.72rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors placeholder:text-isle-text3"
                  style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }}
                />
                {searching && <Loader2 size={10} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-isle-text3" />}
              </div>
            </div>
            {allPacks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <Shield size={32} className="text-isle-text3 opacity-20" />
                <p className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-text3 opacity-40">No packs yet — be the first!</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {allPacks.map(pack => {
                  const leaderColor = TIER_COLOR[pack.leader?.patreon_tier] ?? "#555";
                  const isMine = myPack?.id === pack.id;
                  const memberCount = pack.pack_members?.length ?? 0;
                  return (
                    <div key={pack.id}
                      className="flex gap-4 px-5 py-4 transition-all hover:brightness-105"
                      style={{
                        background: isMine ? "rgba(0,229,255,0.04)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${isMine ? "rgba(0,229,255,0.2)" : "rgba(255,255,255,0.07)"}`,
                        clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
                      }}>
                      {/* Tag */}
                      <div className="px-2.5 py-1.5 font-mono text-[0.78rem] font-bold tracking-[2px] flex-shrink-0 self-start mt-0.5"
                        style={{ background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.25)", color: "#00e5ff" }}>
                        {pack.tag}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-mono text-[0.88rem] font-bold text-isle-text1 truncate">{pack.name}</p>
                          {isMine && (
                            <span className="font-mono text-[0.58rem] tracking-[2px] uppercase flex-shrink-0 px-1.5 py-0.5"
                              style={{ background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.3)", color: "#00e5ff" }}>
                              Your Pack
                            </span>
                          )}
                        </div>
                        {pack.description && (
                          <p className="font-mono text-[0.68rem] text-isle-text3 mt-0.5 line-clamp-1 leading-relaxed">{pack.description}</p>
                        )}
                        <div className="flex items-center gap-3 mt-1.5">
                          <div className="flex items-center gap-1.5">
                            <Avatar name={pack.leader?.username ?? "?"} avatar={pack.leader?.avatar_url ?? null} color={leaderColor} size={5} />
                            <div className="flex items-center gap-1">
                              <Crown size={9} style={{ color: "#ffd700", opacity: 0.7 }} />
                              <Link to={`/profile/${pack.leader?.username}`} className="font-mono text-[0.64rem] text-isle-text3 hover:text-isle-green transition-colors">
                                {pack.leader?.username}
                              </Link>
                            </div>
                          </div>
                          <span className="font-mono text-[0.62rem] text-isle-text3 opacity-50">·</span>
                          <span className="font-mono text-[0.64rem] text-isle-text3">
                            <Users size={9} className="inline mr-1 opacity-50" />{memberCount} member{memberCount !== 1 ? "s" : ""}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex-shrink-0 self-center flex flex-col gap-1.5">
                        <Link
                          to={`/packs/${pack.id}`}
                          className="flex items-center justify-center px-3 py-1.5 font-mono text-[0.65rem] tracking-[1px] uppercase text-isle-text3 border border-white/10 hover:text-isle-text1 hover:border-white/20 transition-all">
                          View
                        </Link>
                        {!isMine && (
                          <button
                            onClick={() => handleJoin(pack.id, pack.name)}
                            disabled={!!actionId || !!myPack}
                            className="px-3 py-1.5 font-mono text-[0.65rem] tracking-[1px] uppercase border transition-all disabled:opacity-30 hover:bg-isle-green/5"
                            style={{ border: "1px solid rgba(90,170,48,0.3)", color: "#5aaa30" }}>
                            {actionId === pack.id ? <Loader2 size={11} className="animate-spin" /> : "Join"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Pack Leaderboard ── */}
      {leaderboard.length > 0 && (
        <div className="mt-8 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Trophy size={12} style={{ color: "#ffd700" }} />
            <p className="font-mono text-[0.65rem] tracking-[4px] uppercase" style={{ color: "rgba(255,255,255,0.22)" }}>Pack Rankings</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {leaderboard.map((pack, i) => {
              const rankColor = i === 0 ? "#ffd700" : i === 1 ? "#c0c0c0" : i === 2 ? "#cd7f32" : "rgba(255,255,255,0.25)";
              const leaderTierColor = TIER_COLOR[pack.leader?.patreon_tier] ?? "#555";
              return (
                <Link to={`/packs/${pack.id}`} key={pack.id}
                  className="flex items-center gap-4 px-4 py-3.5 transition-all hover:brightness-110 group"
                  style={{
                    background: i < 3 ? `${rankColor}06` : "rgba(255,255,255,0.015)",
                    border: `1px solid ${i < 3 ? rankColor + "25" : "rgba(255,255,255,0.06)"}`,
                    clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
                  }}>
                  <div className="flex-shrink-0 w-8 text-center">
                    {i < 3 ? (
                      <Trophy size={16} style={{ color: rankColor }} />
                    ) : (
                      <span className="font-mono text-[0.7rem]" style={{ color: "rgba(255,255,255,0.2)" }}>#{i + 1}</span>
                    )}
                  </div>
                  <div className="flex-shrink-0 px-2 py-1 font-mono text-[0.72rem] font-bold tracking-[2px]"
                    style={{ background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.2)", color: "#00e5ff" }}>
                    {pack.tag}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-[0.82rem] font-bold text-isle-text1 truncate group-hover:text-isle-green transition-colors">{pack.name}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Crown size={8} style={{ color: leaderTierColor, opacity: 0.7 }} />
                      <span className="font-mono text-[0.6rem] text-isle-text3 truncate">{pack.leader?.username}</span>
                    </div>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="font-mono text-[0.85rem] font-bold" style={{ color: rankColor }}>{pack.memberCount}</p>
                    <p className="font-mono text-[0.54rem] text-isle-text3 opacity-50">members</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
