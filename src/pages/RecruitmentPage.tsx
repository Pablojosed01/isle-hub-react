import { useState, useEffect } from "react";
import { Users, Plus, Loader2, Clock, X, Search, Shield, Swords } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { recruitmentApi, type RecruitmentPost } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const TIER_COLOR: Record<string, string> = {
  none: "#555", lone_survivor: "#4ade80", pack_hunter: "#fb923c", alpha: "#f43f5e", one_above_all: "#ffd700",
};

const DINO_SPECIES = [
  "Allosaurus","Baryonyx","Carnotaurus","Ceratosaurus","Dilophosaurus",
  "Giganotosaurus","Herrerasaurus","Megalosaurus","Pachycephalosaurus",
  "Spinosaurus","Stegosaurus","T-Rex","Triceratops","Velociraptor",
  "Ankylosaurus","Beipiaosaurus","Deinonychus","Gallimimus","Iguanodon",
  "Kentrosaurus","Maiasaura","Pteranodon","Quetzalcoatlus","Therizinosaurus",
];

function timeLeft(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  if (d > 0) return `${d}d left`;
  return `${h}h left`;
}

function PostCard({ post, onDelete, isOwn }: { post: RecruitmentPost; onDelete: (id: string) => void; isOwn: boolean }) {
  const { user } = useAuthStore();
  const tcolor = TIER_COLOR[post.users?.patreon_tier ?? "none"];
  const isStaff = user?.role === "admin" || user?.role === "moderator";
  const canDelete = isOwn || isStaff;
  const isLFP = post.post_type === "looking_for_pack";

  async function handleDelete() {
    try {
      await recruitmentApi.delete(post.id);
      onDelete(post.id);
      toast.success("Post removed.");
    } catch {
      toast.error("Failed to remove post.");
    }
  }

  return (
    <div
      className="relative overflow-hidden group transition-all duration-200 hover:-translate-y-0.5"
      style={{
        clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
        background: isLFP ? "rgba(90,170,48,0.04)" : "rgba(212,82,10,0.04)",
        border: `1px solid ${isLFP ? "rgba(90,170,48,0.15)" : "rgba(212,82,10,0.15)"}`,
      }}
    >
      <div className="p-5">
        <div className="flex items-start gap-4">
          {/* Type icon */}
          <div className="flex-shrink-0 w-9 h-9 flex items-center justify-center"
            style={{
              background: isLFP ? "rgba(90,170,48,0.1)" : "rgba(212,82,10,0.1)",
              border: `1px solid ${isLFP ? "rgba(90,170,48,0.2)" : "rgba(212,82,10,0.2)"}`,
            }}>
            {isLFP ? <Search size={15} style={{ color: "#5aaa30" }} /> : <Shield size={15} style={{ color: "#d4520a" }} />}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[0.57rem] tracking-[2px] uppercase px-1.5 py-0.5"
                  style={{
                    background: isLFP ? "rgba(90,170,48,0.1)" : "rgba(212,82,10,0.1)",
                    color: isLFP ? "#5aaa30" : "#d4520a",
                    border: `1px solid ${isLFP ? "rgba(90,170,48,0.2)" : "rgba(212,82,10,0.2)"}`,
                  }}>
                  {isLFP ? "LFP" : "Recruiting"}
                </span>
                <span className="font-mono text-[0.62rem]" style={{ color: tcolor }}>
                  {post.users?.username ?? "Unknown"}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <div className="flex items-center gap-1 font-mono text-[0.57rem] text-isle-text3">
                  <Clock size={8} />
                  {timeLeft(post.expires_at)}
                </div>
                {canDelete && (
                  <button
                    onClick={handleDelete}
                    className="opacity-0 group-hover:opacity-100 text-isle-text3 hover:text-red-400 transition-all p-0.5"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            <h3 className="font-heading text-[0.95rem] tracking-[2px] uppercase mb-1" style={{ color: "var(--text-1)" }}>
              {post.title}
            </h3>
            <p className="font-mono text-[0.72rem] text-isle-text2 leading-relaxed mb-3">
              {post.description}
            </p>

            {post.species_wanted.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap mb-2">
                <span className="font-mono text-[0.58rem] text-isle-text3 uppercase tracking-[1px]">Species:</span>
                {post.species_wanted.map(s => (
                  <span key={s} className="font-mono text-[0.6rem] px-1.5 py-0.5"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "var(--text-2)" }}>
                    {s}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center gap-4 flex-wrap mt-2 pt-2" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
              {post.requirements && (
                <span className="font-mono text-[0.65rem] text-isle-text3">
                  <span className="uppercase tracking-[1px]">Req:</span> {post.requirements}
                </span>
              )}
              {post.contact && (
                <span className="font-mono text-[0.65rem] text-isle-text3">
                  <span className="uppercase tracking-[1px]">Contact:</span> {post.contact}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreatePostModal({ onClose, onCreated }: { onClose: () => void; onCreated: (p: RecruitmentPost) => void }) {
  const [type, setType] = useState<"looking_for_pack" | "pack_recruiting">("looking_for_pack");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [contact, setContact] = useState("");
  const [species, setSpecies] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [speciesInput, setSpeciesInput] = useState("");

  function toggleSpecies(s: string) {
    setSpecies(prev => prev.includes(s) ? prev.filter(x => x !== s) : prev.length < 5 ? [...prev, s] : prev);
  }

  async function handleCreate() {
    if (!title.trim() || !description.trim()) return;
    setSaving(true);
    try {
      const post = await recruitmentApi.create({
        title, description, species_wanted: species,
        requirements: requirements || undefined,
        contact: contact || undefined,
        post_type: type,
      });
      onCreated(post);
      toast.success("Post published!");
      onClose();
    } catch (err: any) {
      if (err?.message?.includes("already_has_post")) {
        toast.error("You already have an active post.");
      } else {
        toast.error("Failed to publish.");
      }
    } finally {
      setSaving(false);
    }
  }

  const filtered = DINO_SPECIES.filter(s => s.toLowerCase().includes(speciesInput.toLowerCase()));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => { if (!saving) onClose(); }} />
      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto"
        style={{
          clipPath: "polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,0 100%)",
          background: "#0d0d0d",
          border: "1px solid rgba(90,170,48,0.25)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg, #5aaa30 0%, rgba(90,170,48,0.3) 60%, transparent 100%)" }} />

        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-heading text-[1rem] tracking-[3px] uppercase" style={{ color: "var(--text-1)" }}>New Post</h2>
            <button onClick={onClose} className="text-isle-text3 hover:text-white transition-colors">
              <X size={16} />
            </button>
          </div>

          {/* Type */}
          <div className="flex gap-2 mb-5">
            {([
              { id: "looking_for_pack",  label: "Looking for Pack",  icon: Search },
              { id: "pack_recruiting",   label: "Pack Recruiting",   icon: Shield },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setType(id)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 font-mono text-[0.65rem] tracking-[1px] uppercase transition-all duration-150"
                style={{
                  background: type === id ? (id === "looking_for_pack" ? "rgba(90,170,48,0.15)" : "rgba(212,82,10,0.15)") : "rgba(255,255,255,0.03)",
                  border: `1px solid ${type === id ? (id === "looking_for_pack" ? "rgba(90,170,48,0.4)" : "rgba(212,82,10,0.4)") : "rgba(255,255,255,0.08)"}`,
                  color: type === id ? (id === "looking_for_pack" ? "#5aaa30" : "#d4520a") : "rgba(255,255,255,0.4)",
                  clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
                }}
              >
                <Icon size={11} />
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label className="block font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">Title *</label>
              <input
                value={title}
                onChange={e => setTitle(e.target.value.slice(0, 100))}
                placeholder="Alpha pack recruiting carnivores..."
                className="w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.78rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors placeholder:text-isle-text3"
                style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }}
              />
            </div>

            <div>
              <label className="block font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">Description * <span className="normal-case tracking-normal text-isle-text3/50">{description.length}/500</span></label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value.slice(0, 500))}
                placeholder="Tell players about your pack or what you're looking for..."
                rows={3}
                className="w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.78rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors placeholder:text-isle-text3 resize-none"
                style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }}
              />
            </div>

            <div>
              <label className="block font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">
                Species wanted <span className="normal-case tracking-normal text-isle-text3/50">(up to 5)</span>
              </label>
              <input
                value={speciesInput}
                onChange={e => setSpeciesInput(e.target.value)}
                placeholder="Search species..."
                className="w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.75rem] text-isle-text1 outline-none focus:border-white/20 transition-colors placeholder:text-isle-text3 mb-2"
                style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }}
              />
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {filtered.map(s => (
                  <button
                    key={s}
                    onClick={() => toggleSpecies(s)}
                    className="font-mono text-[0.6rem] px-2 py-1 transition-all"
                    style={{
                      background: species.includes(s) ? "rgba(90,170,48,0.15)" : "rgba(255,255,255,0.04)",
                      border: `1px solid ${species.includes(s) ? "rgba(90,170,48,0.35)" : "rgba(255,255,255,0.07)"}`,
                      color: species.includes(s) ? "#5aaa30" : "rgba(255,255,255,0.5)",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">Requirements</label>
                <input
                  value={requirements}
                  onChange={e => setRequirements(e.target.value.slice(0, 200))}
                  placeholder="Min level 50, active daily..."
                  className="w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.75rem] text-isle-text1 outline-none focus:border-white/20 transition-colors placeholder:text-isle-text3"
                  style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }}
                />
              </div>
              <div>
                <label className="block font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">Contact</label>
                <input
                  value={contact}
                  onChange={e => setContact(e.target.value.slice(0, 100))}
                  placeholder="Discord: user#1234"
                  className="w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.75rem] text-isle-text1 outline-none focus:border-white/20 transition-colors placeholder:text-isle-text3"
                  style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }}
                />
              </div>
            </div>
          </div>

          <p className="font-mono text-[0.6rem] text-isle-text3 mt-3">Post expires after 7 days. You can only have one active post at a time.</p>

          <div className="flex gap-3 mt-5">
            <button onClick={() => { if (!saving) onClose(); }}
              className="flex-1 py-2.5 font-mono text-[0.65rem] tracking-[2px] uppercase transition-colors"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.4)" }}>
              Cancel
            </button>
            <button
              onClick={handleCreate}
              disabled={saving || !title.trim() || !description.trim()}
              className="flex-1 py-2.5 font-mono text-[0.65rem] tracking-[2px] uppercase text-black transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ background: "#5aaa30", clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
              Publish
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RecruitmentPage() {
  const [posts, setPosts]     = useState<RecruitmentPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState<"all" | "looking_for_pack" | "pack_recruiting">("all");
  const [showCreate, setShowCreate] = useState(false);
  const { user } = useAuthStore();

  useEffect(() => {
    recruitmentApi.list()
      .then(setPosts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === "all" ? posts : posts.filter(p => p.post_type === filter);
  const myPost   = user ? posts.find(p => p.user_id === user.id) : null;

  return (
    <AppLayout>
      {/* Header */}
      <div className="relative mb-8 overflow-hidden px-7 py-6"
        style={{
          clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
          background: "linear-gradient(125deg, rgba(90,170,48,0.07) 0%, rgba(6,9,4,0.92) 60%)",
          border: "1px solid rgba(90,170,48,0.14)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg, #5aaa30 0%, rgba(90,170,48,0.3) 40%, transparent 100%)" }} />
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Social</p>
            <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Recruitment</h1>
            <p className="font-mono text-[0.75rem] text-isle-text3 mt-2">Find a pack or recruit new members.</p>
          </div>
          {user && !myPost && (
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-4 py-2.5 font-mono text-[0.65rem] tracking-[2px] uppercase text-black transition-all hover:brightness-110"
              style={{ background: "#5aaa30", clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}
            >
              <Plus size={12} />
              Post
            </button>
          )}
          {user && myPost && (
            <span className="font-mono text-[0.62rem] text-isle-green opacity-70">You have an active post</span>
          )}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {([
          { id: "all",              label: "All"         },
          { id: "looking_for_pack", label: "LFP"         },
          { id: "pack_recruiting",  label: "Recruiting"  },
        ] as const).map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className="px-3 py-1.5 font-mono text-[0.62rem] tracking-[1.5px] uppercase transition-all duration-150"
            style={filter === f.id
              ? { background: "#5aaa30", color: "#000", clipPath: "polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%)" }
              : { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.4)" }
            }
          >
            {f.label}
          </button>
        ))}
        <span className="ml-auto font-mono text-[0.62rem] text-isle-text3 self-center">
          {filtered.length} post{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 size={24} className="animate-spin text-isle-text3" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-24 flex flex-col items-center justify-center text-center"
          style={{ border: "1px dashed rgba(255,255,255,0.08)" }}>
          <Users size={32} className="mb-4 opacity-20 text-isle-text3" />
          <p className="font-heading text-[1.1rem] tracking-[3px] uppercase text-isle-text3 mb-2">No posts yet</p>
          <p className="font-mono text-[0.75rem] text-isle-text3 opacity-60">Be the first to post!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map(p => (
            <PostCard
              key={p.id}
              post={p}
              isOwn={user?.id === p.user_id}
              onDelete={id => setPosts(prev => prev.filter(x => x.id !== id))}
            />
          ))}
        </div>
      )}

      {showCreate && (
        <CreatePostModal
          onClose={() => setShowCreate(false)}
          onCreated={p => setPosts(prev => [p, ...prev])}
        />
      )}
    </AppLayout>
  );
}
