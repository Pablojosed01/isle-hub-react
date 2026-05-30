import { useState, useEffect } from "react";
import { UserPlus, Check, X, Send, Zap, Users, Trash2, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import { friendsApi, type Friend, type FriendRequest } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";
import ConfirmModal from "@/components/ui/ConfirmModal";

const TELEPORT_COST: Record<string, number | null> = {
  pack_hunter: 10000, alpha: 5000, one_above_all: 0,
};

const TIER_COLOR: Record<string, string> = {
  none: "#555", lone_survivor: "#4ade80", pack_hunter: "#fb923c", alpha: "#f43f5e", one_above_all: "#ffd700",
};
const TIER_LABEL: Record<string, string> = {
  none: "No Tier", lone_survivor: "Lone Survivor", pack_hunter: "Pack Hunter", alpha: "Alpha", one_above_all: "One Above All",
};

const ONLINE_THRESHOLD_MS = 90_000; // 90 seconds — just over the 60s heartbeat interval

function isOnline(last_seen: string | null): boolean {
  if (!last_seen) return false;
  return Date.now() - new Date(last_seen).getTime() < ONLINE_THRESHOLD_MS;
}

function Avatar({ name, avatar, color, size = 44 }: { name: string; avatar: string | null; color: string; size?: number }) {
  const style = { width: size, height: size, flexShrink: 0 as const, border: `2px solid ${color}40`, boxShadow: `0 0 12px ${color}20` };
  if (avatar) {
    return <img src={avatar} alt={name} className="rounded-sm object-cover" style={style} />;
  }
  return (
    <div className="rounded-sm flex items-center justify-center font-heading"
      style={{ ...style, background: `${color}15`, color, fontSize: size * 0.4 }}>
      {name[0].toUpperCase()}
    </div>
  );
}

function FriendCard({ friend, onRemove, removing, online, teleportCost, onTeleport, teleporting }: {
  friend: Friend; onRemove: (id: string, username: string) => void; removing: boolean; online: boolean;
  teleportCost: number | null | undefined; onTeleport: (id: string) => void; teleporting: boolean;
}) {
  const color = TIER_COLOR[friend.tier] ?? "#555";
  return (
    <div className="group relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5"
      style={{
        clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
        background: "rgba(255,255,255,0.02)",
        border: `1px solid ${online ? "rgba(90,170,48,0.18)" : "rgba(255,255,255,0.07)"}`,
      }}>
      <div className="absolute top-0 left-0 right-0 h-[1px] opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ background: `linear-gradient(90deg,${color}60,transparent)` }} />
      <div className="p-4 flex items-center gap-3">
        <div className="relative flex-shrink-0">
          <Avatar name={friend.username} avatar={friend.avatar} color={color} size={44} />
          {online && (
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
              style={{ background: "#5aaa30", borderColor: "#0a0f07", boxShadow: "0 0 6px rgba(90,170,48,0.7)" }} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Link to={`/profile/${friend.username}`}
              className="font-mono text-[0.88rem] font-bold text-isle-text1 hover:text-isle-green transition-colors truncate">
              {friend.username}
            </Link>
            {online && (
              <span className="font-mono text-[0.55rem] tracking-[1.5px] uppercase px-1.5 py-0.5 flex-shrink-0"
                style={{ background: "rgba(90,170,48,0.12)", color: "#5aaa30", border: "1px solid rgba(90,170,48,0.3)" }}>
                Online
              </span>
            )}
          </div>
          <span className="font-mono text-[0.62rem] tracking-[1.5px] uppercase px-1.5 py-0.5 mt-1 inline-block"
            style={{ background: `${color}15`, color, border: `1px solid ${color}25` }}>
            {TIER_LABEL[friend.tier] ?? "No Tier"}
          </span>
        </div>
        <div className="flex flex-col gap-1.5 flex-shrink-0">
          {teleportCost != null && (
            <button onClick={() => onTeleport(friend.id)} disabled={teleporting}
              className="px-2.5 py-1.5 font-mono text-[0.62rem] tracking-[1px] uppercase transition-all hover:brightness-110 disabled:opacity-40 flex items-center justify-center gap-1"
              style={{ background: "rgba(255,215,0,0.08)", border: "1px solid rgba(255,215,0,0.25)", color: "#ffd700" }}
              title={teleportCost === 0 ? "Free teleport" : `${teleportCost.toLocaleString()} Fossils`}>
              {teleporting ? <Loader2 size={9} className="animate-spin" /> : <Zap size={9} />}
              {teleportCost === 0 ? "Free" : `${(teleportCost / 1000).toFixed(0)}k`}
            </button>
          )}
          <Link to={`/profile/${friend.username}`}
            className="px-2.5 py-1.5 font-mono text-[0.62rem] tracking-[1px] uppercase transition-all hover:brightness-110 text-center"
            style={{ background: "rgba(212,82,10,0.12)", border: "1px solid rgba(212,82,10,0.25)", color: "#d4520a" }}>
            Profile
          </Link>
          <button onClick={() => onRemove(friend.id, friend.username)} disabled={removing}
            className="px-2.5 py-1.5 font-mono text-[0.62rem] tracking-[1px] uppercase text-isle-text3 hover:text-isle-red hover:border-isle-red/30 transition-all disabled:opacity-40 flex items-center justify-center gap-1"
            style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
            {removing ? <Loader2 size={9} className="animate-spin" /> : <Trash2 size={9} />}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function FriendsPage() {
  const { user, adjustFragments } = useAuthStore();
  const myTier = user?.patreon_tier ?? "none";
  const teleportCost = TELEPORT_COST[myTier] ?? null;

  const [friends,  setFriends]  = useState<Friend[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [loading,  setLoading]  = useState(true);

  const [search,      setSearch]      = useState("");
  const [addUser,     setAddUser]     = useState("");
  const [sending,     setSending]     = useState(false);
  const [actionId,    setActionId]    = useState<string | null>(null);
  const [teleportingId, setTeleportingId] = useState<string | null>(null);

  const [confirmRemove, setConfirmRemove] = useState<{ id: string; username: string } | null>(null);

  useEffect(() => { document.title = "Friends | The Pit"; }, []);

  useEffect(() => {
    friendsApi.list().then(d => {
      setFriends(d.friends);
      setRequests(d.requests);
    }).catch(() => toast.error("Failed to load friends."))
      .finally(() => setLoading(false));
  }, []);

  async function handleSendRequest() {
    const name = addUser.trim();
    if (!name) return;
    setSending(true);
    try {
      await friendsApi.request(name);
      toast.success(`Friend request sent to ${name}.`);
      setAddUser("");
      const d = await friendsApi.list();
      setFriends(d.friends); setRequests(d.requests);
    } catch (err: any) {
      const map: Record<string, string> = {
        user_not_found: "User not found.", already_friends: "Already friends.",
        request_exists: "Request already sent.", cannot_add_self: "Can't add yourself.",
      };
      toast.error(map[err?.message] ?? "Failed to send request.");
    } finally { setSending(false); }
  }

  async function handleAccept(id: string, username: string) {
    setActionId(id);
    try {
      await friendsApi.accept(id);
      toast.success(`${username} is now your friend!`);
      const d = await friendsApi.list();
      setFriends(d.friends); setRequests(d.requests);
    } catch { toast.error("Failed to accept request."); }
    finally { setActionId(null); }
  }

  async function handleDecline(id: string) {
    setActionId(id);
    try {
      await friendsApi.remove(id);
      setRequests(prev => prev.filter(r => r.id !== id));
    } catch { toast.error("Failed to decline request."); }
    finally { setActionId(null); }
  }

  async function handleTeleport(friendshipId: string) {
    setTeleportingId(friendshipId);
    try {
      const res = await friendsApi.teleport(friendshipId);
      if (res.cost > 0) adjustFragments(-res.cost);
      toast.success(res.cost === 0 ? "Teleporting to friend..." : `Teleporting! −${res.cost.toLocaleString()} Fossils`);
    } catch (err: any) {
      const map: Record<string, string> = {
        tier_required:           "Pack Hunter tier or above required.",
        insufficient_fragments:  "Not enough Fossils.",
        steam_not_linked:        "Link your Steam account first.",
        friend_steam_not_linked: "Your friend hasn't linked Steam.",
        rcon_failed:             "Server is offline or unreachable.",
      };
      toast.error(map[err?.message] ?? "Teleport failed.");
    } finally { setTeleportingId(null); }
  }

  async function handleRemove(id: string, username: string) {
    setActionId(id);
    try {
      await friendsApi.remove(id);
      setFriends(prev => prev.filter(f => f.id !== id));
      toast(`${username} removed from friends.`);
    } catch { toast.error("Failed to remove friend."); }
    finally { setActionId(null); setConfirmRemove(null); }
  }

  const filteredFriends = friends.filter(f =>
    !search || f.username.toLowerCase().includes(search.toLowerCase())
  );
  const onlineFriends  = filteredFriends.filter(f => isOnline(f.last_seen));
  const offlineFriends = filteredFriends.filter(f => !isOnline(f.last_seen));
  const incoming = requests.filter(r => r.direction === "incoming");
  const outgoing  = requests.filter(r => r.direction === "outgoing");

  return (
    <AppLayout>
      {confirmRemove && (
        <ConfirmModal
          title="Remove Friend"
          description={`Remove ${confirmRemove.username} from your friends list? You can always send a new request later.`}
          confirmLabel="Remove"
          loading={actionId === confirmRemove.id}
          onConfirm={() => handleRemove(confirmRemove.id, confirmRemove.username)}
          onCancel={() => setConfirmRemove(null)}
        />
      )}
      {/* Header */}
      <div className="relative mb-8 overflow-hidden px-7 py-6" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(90,170,48,0.09) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(90,170,48,0.15)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #5aaa30 0%, #7acc44 20%, rgba(90,170,48,0.12) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(90,170,48,0.4)",
        }} />
        <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Social</p>
        <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Friends</h1>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Friends list */}
        <div className="lg:col-span-2">
          {/* Search + count */}
          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 relative">
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search friends..."
                className="w-full bg-isle-bg3 border border-white/10 px-4 py-2.5 font-mono text-[0.85rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors"
                style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
            </div>
            <div className="flex items-center gap-2 px-3 py-2.5 flex-shrink-0"
              style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <Users size={12} className="text-isle-text3" />
              <span className="font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-text3">
                {friends.length}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={24} className="animate-spin text-isle-text3" />
            </div>
          ) : filteredFriends.length === 0 ? (
            <div className="py-16 text-center" style={{ border: "1px dashed rgba(255,255,255,0.07)" }}>
              <Users size={28} className="mx-auto text-isle-text3 opacity-20 mb-3" />
              <p className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-text3">
                {search ? "No friends match your search" : "No friends yet — send a request!"}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {onlineFriends.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full" style={{ background: "#5aaa30", boxShadow: "0 0 6px rgba(90,170,48,0.8)" }} />
                    <span className="font-mono text-[0.69rem] tracking-[3px] uppercase text-isle-text3">
                      Online — {onlineFriends.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {onlineFriends.map(friend => (
                      <FriendCard key={friend.id} friend={friend} online={true}
                        teleportCost={teleportCost} onTeleport={handleTeleport} teleporting={teleportingId === friend.id}
                        onRemove={(id, username) => setConfirmRemove({ id, username })} removing={actionId === friend.id} />
                    ))}
                  </div>
                </div>
              )}
              {offlineFriends.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full bg-white/20" />
                    <span className="font-mono text-[0.69rem] tracking-[3px] uppercase text-isle-text3">
                      Offline — {offlineFriends.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {offlineFriends.map(friend => (
                      <FriendCard key={friend.id} friend={friend} online={false}
                        teleportCost={teleportCost} onTeleport={handleTeleport} teleporting={teleportingId === friend.id}
                        onRemove={(id, username) => setConfirmRemove({ id, username })} removing={actionId === friend.id} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right panel */}
        <div className="flex flex-col gap-4">
          {/* Add friend */}
          <div className="p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <div className="flex items-center gap-2 mb-4">
              <UserPlus size={13} className="text-isle-green" />
              <p className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-text2">Add Friend</p>
            </div>
            <div className="flex gap-2">
              <input value={addUser} onChange={e => setAddUser(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSendRequest()}
                placeholder="Username..."
                className="flex-1 bg-isle-bg3 border border-white/10 px-3 py-2 font-mono text-[0.81rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors"
                style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }} />
              <button onClick={handleSendRequest} disabled={!addUser.trim() || sending}
                className="px-3 py-2 bg-isle-green text-black font-mono text-[0.75rem] hover:brightness-110 transition-all clip-btn disabled:opacity-40 disabled:cursor-not-allowed flex items-center">
                {sending ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
              </button>
            </div>
          </div>

          {/* Incoming requests */}
          {incoming.length > 0 && (
            <div className="p-5" style={{ background: "rgba(212,82,10,0.04)", border: "1px solid rgba(212,82,10,0.2)" }}>
              <p className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-text2 mb-4">
                Requests <span style={{ color: "#d4520a" }}>({incoming.length})</span>
              </p>
              <div className="flex flex-col gap-3">
                {incoming.map(req => {
                  const color = TIER_COLOR[req.tier] ?? "#555";
                  return (
                    <div key={req.id} className="flex items-center gap-3 px-3 py-2.5"
                      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <Avatar name={req.username} avatar={req.avatar} color={color} size={36} />
                      <div className="flex-1 min-w-0">
                        <Link to={`/profile/${req.username}`}
                          className="font-mono text-[0.81rem] text-isle-text1 hover:text-isle-green transition-colors block truncate">
                          {req.username}
                        </Link>
                        <span className="font-mono text-[0.58rem] uppercase" style={{ color }}>{TIER_LABEL[req.tier] ?? ""}</span>
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <button onClick={() => handleAccept(req.id, req.username)} disabled={actionId === req.id}
                          className="p-1.5 transition-colors hover:bg-isle-green/10 disabled:opacity-40"
                          style={{ color: "#5aaa30", border: "1px solid rgba(90,170,48,0.25)" }}>
                          {actionId === req.id ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                        </button>
                        <button onClick={() => handleDecline(req.id)} disabled={actionId === req.id}
                          className="p-1.5 text-isle-text3 hover:text-isle-red transition-colors disabled:opacity-40"
                          style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Outgoing requests */}
          {outgoing.length > 0 && (
            <div className="p-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <p className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-text2 mb-4">
                Sent <span className="text-isle-text3">({outgoing.length})</span>
              </p>
              <div className="flex flex-col gap-3">
                {outgoing.map(req => {
                  const color = TIER_COLOR[req.tier] ?? "#555";
                  return (
                    <div key={req.id} className="flex items-center gap-2 px-3 py-2.5"
                      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <Avatar name={req.username} avatar={req.avatar} color={color} size={32} />
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-[0.81rem] text-isle-text1 truncate">{req.username}</p>
                        <p className="font-mono text-[0.6rem] text-isle-text3">Pending...</p>
                      </div>
                      <button onClick={() => handleDecline(req.id)} disabled={actionId === req.id}
                        className="font-mono text-[0.62rem] tracking-[1px] uppercase text-isle-text3 hover:text-isle-red transition-colors disabled:opacity-40">
                        Cancel
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Teleport info */}
          <div className="p-4" style={{ background: "rgba(255,215,0,0.04)", border: "1px solid rgba(255,215,0,0.15)" }}>
            <p className="font-mono text-[0.7rem] tracking-[1px] uppercase mb-1" style={{ color: "#ffd700" }}>
              <Zap size={11} className="inline mr-1" />Teleport Perk
            </p>
            {teleportCost != null ? (
              <p className="font-mono text-[0.7rem] text-isle-text2 leading-relaxed">
                {teleportCost === 0
                  ? "One Above All — free teleport to any friend."
                  : `Cost: ${teleportCost.toLocaleString()} Fossils per teleport. Click ⚡ on a friend card.`}
              </p>
            ) : (
              <p className="font-mono text-[0.7rem] text-isle-text3 leading-relaxed">
                Available from <span style={{ color: "#fb923c" }}>Pack Hunter</span> tier and above. Visit{" "}
                <a href="/patreon" className="underline" style={{ color: "#ffd700" }}>Patreon</a> to upgrade.
              </p>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
