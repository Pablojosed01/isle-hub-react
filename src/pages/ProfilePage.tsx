import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { UserPlus, Edit2, X, Loader2, Check, ShoppingBag, Star, ArrowLeft, MessageSquare, TrendingUp, Gift, Flag } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import { profileApi, marketplaceApi, friendsApi, reviewsApi, fragmentsApi, reportsApi, type Listing, type SellerReviewApi } from "@/lib/api";
import { StarRating, StarRatingInput } from "@/components/ui/StarRating";
import { FragmentIcon } from "@/components/svg/DinoSVGs";

const TIER_COLOR: Record<string, string> = {
  none: "#555555", lone_survivor: "#4ade80", pack_hunter: "#fb923c", alpha: "#f43f5e", one_above_all: "#ffd700",
};
const ROLE_LABEL: Record<string, { label: string; color: string } | null> = {
  admin:     { label: "Admin",     color: "#d4520a" },
  moderator: { label: "Moderator", color: "#00e5ff" },
  vip:       { label: "VIP",       color: "#ffd700" },
  user:      null,
};
const RARITY_COLOR: Record<string, string> = {
  common: "#aaaaaa", rare: "#00e5ff", legendary: "#ffd700",
};

function GiftModal({ target, senderBalance, onClose, onSent }: {
  target: string; senderBalance: number; onClose: () => void;
  onSent: (newBalance: number) => void;
}) {
  const [amount, setAmount] = useState("");
  const [sending, setSending] = useState(false);
  const parsed = Number(amount);
  const canSend = parsed >= 1 && parsed <= senderBalance && Number.isInteger(parsed);

  async function handleSend() {
    if (!canSend) return;
    setSending(true);
    try {
      const res = await fragmentsApi.transfer(target, parsed);
      onSent(res.newBalance);
      toast.success(`Sent ${parsed.toLocaleString()} Fossils to ${target}!`);
      onClose();
    } catch (err: any) {
      const msg = err?.message ?? "";
      if (msg.includes("insufficient")) toast.error("Not enough Fossils.");
      else if (msg.includes("user_not_found")) toast.error("User not found.");
      else toast.error("Transfer failed.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => { if (!sending) onClose(); }} />
      <div className="relative z-10 w-full max-w-sm p-8"
        style={{
          clipPath: "polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,0 100%)",
          background: "linear-gradient(140deg,#0e0e0e,#111)",
          border: "1px solid rgba(90,170,48,0.3)",
          boxShadow: "0 0 60px rgba(0,0,0,0.8), 0 0 40px rgba(90,170,48,0.06)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg,#5aaa30,#5aaa3040 50%,transparent)" }} />
        <button onClick={onClose} disabled={sending}
          className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 disabled:opacity-40 transition-colors">
          <X size={15} />
        </button>
        <p className="font-mono text-[0.65rem] tracking-[4px] uppercase mb-1" style={{ color: "rgba(90,170,48,0.5)" }}>
          // Gift Fossils
        </p>
        <p className="font-heading text-[1.1rem] tracking-[2px] text-isle-text1 mb-1">
          Send to <span style={{ color: "#5aaa30" }}>{target}</span>
        </p>
        <p className="font-mono text-[0.65rem] text-isle-text3 mb-5">
          Balance: <span className="text-isle-text2">{senderBalance.toLocaleString()}</span> Fossils
        </p>
        <div className="mb-5">
          <label className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Amount</label>
          <input
            type="number" min={1} max={senderBalance} step={1}
            value={amount} onChange={e => setAmount(e.target.value)}
            placeholder="e.g. 5000"
            className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.88rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors"
            style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}
            onKeyDown={e => { if (e.key === "Enter" && canSend) handleSend(); }}
          />
          {amount && !canSend && (
            <p className="font-mono text-[0.6rem] text-red-400 mt-1">
              {parsed > senderBalance ? "Insufficient Fossils" : "Enter a valid amount"}
            </p>
          )}
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} disabled={sending}
            className="flex-1 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 hover:border-white/20 transition-colors disabled:opacity-40">
            Cancel
          </button>
          <button onClick={handleSend} disabled={!canSend || sending}
            className="flex-1 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase font-bold text-black transition-all disabled:opacity-60 flex items-center justify-center gap-2"
            style={{
              background: "linear-gradient(135deg,#5aaa30,#4a8a22)",
              clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))",
            }}>
            {sending && <Loader2 size={12} className="animate-spin" />}
            {sending ? "Sending..." : <><Gift size={12} /> Send</>}
          </button>
        </div>
      </div>
    </div>
  );
}

const ACHIEVEMENTS = [
  { id: "survivor",       label: "Survivor",        desc: "Joined The Pit",              icon: "🦕", color: "#5aaa30",  check: () => true },
  { id: "trader",         label: "Trader",          desc: "Made your first sale",         icon: "💼", color: "#00e5ff",  check: (p: any) => (p.total_sales ?? 0) >= 1 },
  { id: "merchant",       label: "Merchant",        desc: "10+ marketplace sales",        icon: "🏪", color: "#d4520a",  check: (p: any) => (p.total_sales ?? 0) >= 10 },
  { id: "fossil_baron",   label: "Fossil Baron",    desc: "50+ marketplace sales",        icon: "🦴", color: "#ffd700",  check: (p: any) => (p.total_sales ?? 0) >= 50 },
  { id: "supporter",      label: "Supporter",       desc: "Active Patreon supporter",     icon: "❤️", color: "#f43f5e",  check: (p: any) => p.patreon_tier !== "none" },
  { id: "alpha",          label: "Alpha",           desc: "Reached Alpha tier",           icon: "🔥", color: "#f43f5e",  check: (p: any) => p.patreon_tier === "alpha" || p.patreon_tier === "one_above_all" },
  { id: "apex",           label: "Apex",            desc: "One Above All tier",           icon: "👑", color: "#ffd700",  check: (p: any) => p.patreon_tier === "one_above_all" },
  { id: "staff",          label: "Staff",           desc: "Server staff member",          icon: "🛡️", color: "#d4520a",  check: (p: any) => p.role === "admin" || p.role === "moderator" },
  { id: "veteran",        label: "Veteran",         desc: "Member for 30+ days",          icon: "⚔️", color: "#888",     check: (p: any) => p.member_since && (Date.now() - new Date(p.member_since).getTime() > 30 * 86400000) },
] as const;

function ReportModal({ target, onClose }: { target: string; onClose: () => void }) {
  const REASONS = [
    { id: "cheating",      label: "Cheating / Exploiting" },
    { id: "harassment",    label: "Harassment"            },
    { id: "spam",          label: "Spam"                  },
    { id: "inappropriate", label: "Inappropriate content" },
    { id: "other",         label: "Other"                 },
  ];
  const [reason, setReason]     = useState("");
  const [desc, setDesc]         = useState("");
  const [sending, setSending]   = useState(false);

  async function handleSend() {
    if (!reason) return;
    setSending(true);
    try {
      await reportsApi.submit(target, reason, desc || undefined);
      toast.success("Report submitted. Our mods will review it.");
      onClose();
    } catch (err: any) {
      const msg = err?.message ?? "";
      if (msg.includes("already_reported")) toast.error("You already reported this player today.");
      else if (msg.includes("user_not_found")) toast.error("Player not found.");
      else toast.error("Failed to submit report.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => { if (!sending) onClose(); }} />
      <div className="relative z-10 w-full max-w-sm p-7"
        style={{
          clipPath: "polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,0 100%)",
          background: "#0d0d0d",
          border: "1px solid rgba(255,68,68,0.25)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg, #ff4444 0%, rgba(255,68,68,0.3) 60%, transparent 100%)" }} />
        <button onClick={onClose} disabled={sending}
          className="absolute top-4 right-4 text-isle-text3 hover:text-white transition-colors">
          <X size={15} />
        </button>
        <p className="font-mono text-[0.6rem] tracking-[4px] uppercase mb-1" style={{ color: "rgba(255,68,68,0.5)" }}>// Report Player</p>
        <p className="font-heading text-[1rem] tracking-[2px] text-isle-text1 mb-5">
          Report <span style={{ color: "#ff4444" }}>{target}</span>
        </p>

        <div className="mb-4">
          <p className="font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 mb-2">Reason *</p>
          <div className="flex flex-col gap-1.5">
            {REASONS.map(r => (
              <button key={r.id} onClick={() => setReason(r.id)}
                className="flex items-center gap-2 px-3 py-2 font-mono text-[0.72rem] text-left transition-all"
                style={{
                  background: reason === r.id ? "rgba(255,68,68,0.12)" : "rgba(255,255,255,0.03)",
                  border: `1px solid ${reason === r.id ? "rgba(255,68,68,0.35)" : "rgba(255,255,255,0.07)"}`,
                  color: reason === r.id ? "#ff4444" : "rgba(255,255,255,0.5)",
                  clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
                }}>
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-5">
          <label className="block font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-text3 mb-1.5">
            Details <span className="normal-case tracking-normal opacity-50">(optional)</span>
          </label>
          <textarea value={desc} onChange={e => setDesc(e.target.value.slice(0, 500))} rows={3}
            placeholder="Describe what happened..."
            className="w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.75rem] text-isle-text1 outline-none focus:border-red-500/20 transition-colors placeholder:text-isle-text3 resize-none"
            style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }} />
        </div>

        <div className="flex gap-3">
          <button onClick={() => { if (!sending) onClose(); }}
            className="flex-1 py-2.5 font-mono text-[0.65rem] tracking-[2px] uppercase transition-colors"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.4)" }}>
            Cancel
          </button>
          <button onClick={handleSend} disabled={sending || !reason}
            className="flex-1 py-2.5 font-mono text-[0.65rem] tracking-[2px] uppercase text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{ background: "#c0392b", clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
            {sending ? <Loader2 size={11} className="animate-spin" /> : <Flag size={11} />}
            Submit Report
          </button>
        </div>
      </div>
    </div>
  );
}

function ReviewModal({ target, onClose, onSubmit, submitting }: {
  target: string; onClose: () => void; submitting: boolean;
  onSubmit: (rating: number, comment: string) => void;
}) {
  const [rating, setRating]   = useState(5);
  const [comment, setComment] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => { if (!submitting) onClose(); }} />
      <div className="relative z-10 w-full max-w-sm p-8"
        style={{
          clipPath: "polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,0 100%)",
          background: "linear-gradient(140deg,#0e0e0e,#111)",
          border: "1px solid rgba(255,215,0,0.25)",
          boxShadow: "0 0 60px rgba(0,0,0,0.8), 0 0 40px rgba(255,215,0,0.06)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg,#ffd700,#ffd70040 50%,transparent)" }} />
        <button onClick={onClose} disabled={submitting}
          className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 disabled:opacity-40 transition-colors">
          <X size={15} />
        </button>
        <p className="font-mono text-[0.65rem] tracking-[4px] uppercase mb-1" style={{ color: "rgba(255,215,0,0.5)" }}>
          // Leave a Review
        </p>
        <p className="font-heading text-[1.1rem] tracking-[2px] text-isle-text1 mb-6">
          Rating <span style={{ color: "#ffd700" }}>{target}</span>
        </p>
        <div className="mb-4">
          <p className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 mb-2">Your Rating</p>
          <StarRatingInput value={rating} onChange={setRating} />
        </div>
        <div className="mb-6">
          <label className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">
            Comment <span style={{ color: "rgba(255,255,255,0.2)" }}>(optional)</span>
          </label>
          <textarea value={comment} onChange={e => setComment(e.target.value.slice(0, 300))} rows={3}
            placeholder="Describe your experience..."
            className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.81rem] text-isle-text1 outline-none focus:border-isle-yellow/30 resize-none transition-colors"
            style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
          <p className="font-mono text-[0.6rem] text-isle-text3 mt-1 text-right">{comment.length}/300</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} disabled={submitting}
            className="flex-1 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 hover:border-white/20 transition-colors disabled:opacity-40">
            Cancel
          </button>
          <button onClick={() => onSubmit(rating, comment)} disabled={submitting}
            className="flex-1 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase font-bold text-black transition-all disabled:opacity-60 flex items-center justify-center gap-2"
            style={{
              background: "linear-gradient(135deg,#ffd700,#e8a800)",
              clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))",
            }}>
            {submitting && <Loader2 size={12} className="animate-spin" />}
            {submitting ? "Submitting..." : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user, updateProfile } = useAuthStore();
  const navigate     = useNavigate();

  const [profile, setProfile]   = useState<Awaited<ReturnType<typeof profileApi.get>> | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [reviews, setReviews]                   = useState<SellerReviewApi[]>([]);
  const [showReview, setShowReview]             = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showGift, setShowGift]                 = useState(false);
  const [showReport, setShowReport]             = useState(false);
  const [addingFriend, setAddingFriend]         = useState(false);
  const [friendStatus, setFriendStatus]         = useState<"none" | "sent" | "friends">("none");
  const [trades, setTrades]                     = useState<{ species: string; rarity: string; level: number; price: number; dino_name: string | null; created_at: string }[]>([]);
  const [tradesVisible, setTradesVisible]       = useState(false);

  const isOwn = user?.username === username;

  useEffect(() => {
    if (!username) return;
    setLoading(true);
    setError(null);
    setProfile(null);
    setListings([]);
    setFriendStatus("none");

    const friendsCheck = user && !isOwn
      ? friendsApi.list().catch(() => ({ friends: [], requests: [] }))
      : Promise.resolve({ friends: [], requests: [] });

    Promise.all([
      profileApi.get(username),
      marketplaceApi.listings(),
      reviewsApi.get(username).catch(() => [] as SellerReviewApi[]),
      friendsCheck,
      profileApi.trades(username).catch(() => ({ sales: [], showSales: false })),
    ]).then(([p, all, revs, fd, tr]) => {
      setProfile(p);
      document.title = `${p.username} | The Pit`;
      setListings(all.filter(l => l.seller === username));
      setReviews(revs);
      if (tr.showSales) setTrades(tr.sales);
      setTradesVisible(tr.showSales);
      if (fd.friends.some((f: any) => f.username === username)) setFriendStatus("friends");
      else if (fd.requests.some((r: any) => r.username === username)) setFriendStatus("sent");
    }).catch((err: Error) => {
      setError(err.message ?? "not_found");
    }).finally(() => setLoading(false));
  }, [username]);

  // Poll last_seen every 30s so online status updates without F5
  useEffect(() => {
    if (!username) return;
    const id = setInterval(() => {
      profileApi.get(username).then(p => {
        setProfile(prev => prev ? { ...prev, last_seen: p.last_seen } : prev);
      }).catch(() => {});
    }, 30_000);
    return () => clearInterval(id);
  }, [username]);

  if (!username) { navigate("/", { replace: true }); return null; }

  const bgStyle = {
    backgroundImage: "url('/banner-dashboard.png')",
    backgroundSize: "cover" as const,
    backgroundPosition: "center 60%",
    backgroundRepeat: "no-repeat" as const,
    backgroundAttachment: "fixed" as const,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center relative" style={bgStyle}>
        <div className="absolute inset-0" style={{ background: "linear-gradient(145deg,rgba(3,5,2,0.97) 0%,rgba(5,8,3,0.96) 40%,rgba(4,7,2,0.93) 70%,rgba(3,5,2,0.87) 100%)" }} />
        <Loader2 size={28} className="animate-spin text-isle-text3 relative z-10" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 relative" style={bgStyle}>
        <div className="absolute inset-0" style={{ background: "linear-gradient(145deg,rgba(3,5,2,0.97) 0%,rgba(5,8,3,0.96) 40%,rgba(4,7,2,0.93) 70%,rgba(3,5,2,0.87) 100%)" }} />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <p className="font-mono text-[0.75rem] tracking-[5px] uppercase text-isle-text3">
            {error === "profile_private" ? "// Profile is private" : "// Profile not found"}
          </p>
          <h1 className="font-heading text-4xl tracking-widest text-isle-text1">{username}</h1>
          <p className="font-mono text-[0.72rem] text-isle-text3 opacity-50">
            {error === "profile_private"
              ? "This player has set their profile to private."
              : "No player found with this username."}
          </p>
          <button onClick={() => navigate(-1)}
            className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-orange hover:brightness-110 transition-all flex items-center gap-2">
            <ArrowLeft size={12} /> Go Back
          </button>
        </div>
      </div>
    );
  }

  const tierColor = TIER_COLOR[profile.patreon_tier ?? "none"];
  const roleBadge = ROLE_LABEL[profile.role ?? "user"] ?? null;

  function timeAgo(iso: string | null): string {
    if (!iso) return "Never";
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 2)   return "Just now";
    if (mins < 60)  return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)   return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30)  return `${days}d ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;
    return `${Math.floor(months / 12)}y ago`;
  }

  const ONLINE_THRESHOLD_MS = 90_000;
  const isOnline = profile.last_seen
    ? Date.now() - new Date(profile.last_seen).getTime() < ONLINE_THRESHOLD_MS
    : false;
  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  async function handleSubmitReview(rating: number, comment: string) {
    if (!username) return;
    setSubmittingReview(true);
    try {
      const newReview = await reviewsApi.submit(username, rating, comment);
      setReviews(prev => [newReview, ...prev]);
      setShowReview(false);
      toast.success("Review submitted.");
    } catch (err: any) {
      const msg = err?.message ?? "";
      if (msg.includes("already_reviewed"))     toast.error("You already reviewed this player.");
      else if (msg.includes("cannot_review_self")) toast.error("You can't review yourself.");
      else toast.error("Failed to submit review.");
    }
    setSubmittingReview(false);
  }

  return (
    <div className="min-h-screen relative" style={bgStyle}>
      <div className="absolute inset-0 pointer-events-none" style={{
        background: "linear-gradient(145deg,rgba(3,5,2,0.97) 0%,rgba(5,8,3,0.96) 40%,rgba(4,7,2,0.93) 70%,rgba(3,5,2,0.87) 100%)",
        zIndex: 0,
      }} />

      <div className="relative" style={{ zIndex: 1 }}>
        {showReview && (
          <ReviewModal target={username} onClose={() => setShowReview(false)} onSubmit={handleSubmitReview} submitting={submittingReview} />
        )}
        {showReport && !isOwn && (
          <ReportModal target={username} onClose={() => setShowReport(false)} />
        )}
        {showGift && user && (
          <GiftModal
            target={username}
            senderBalance={user.fragments ?? 0}
            onClose={() => setShowGift(false)}
            onSent={(newBalance) => { updateProfile({ fragments: newBalance }); }}
          />
        )}

        {/* ── Hero banner ── */}
        <div className="relative w-full overflow-hidden h-[180px] sm:h-[240px] lg:h-[280px]" style={{ borderBottom: `1px solid ${tierColor}25` }}>
          {/* Atmospheric tier glow */}
          <div className="absolute inset-0" style={{
            background: `radial-gradient(ellipse 90% 180% at 25% 110%, ${tierColor}22 0%, transparent 55%)`,
          }} />
          <div className="absolute inset-0" style={{
            background: `radial-gradient(ellipse 50% 100% at 75% 90%, ${tierColor}10 0%, transparent 60%)`,
          }} />
          {/* Shimmer if not no-tier */}
          {tierColor !== "#555555" && (
            <div className="absolute inset-0 pointer-events-none" style={{
              background: `linear-gradient(125deg,${tierColor}06 0%,transparent 40%,${tierColor}05 80%,transparent 100%)`,
              backgroundSize: "200% 200%",
              animation: "shimmer-holo 5s linear infinite",
            }} />
          )}
          {/* Subtle grid */}
          <div className="absolute inset-0 pointer-events-none" style={{
            opacity: 0.022,
            backgroundImage: `linear-gradient(${tierColor} 1px, transparent 1px), linear-gradient(90deg, ${tierColor} 1px, transparent 1px)`,
            backgroundSize: "55px 55px",
          }} />
          {/* Bottom fade */}
          <div className="absolute bottom-0 left-0 right-0 h-40" style={{
            background: "linear-gradient(to bottom, transparent 0%, rgba(4,6,3,0.85) 60%, rgba(4,6,3,0.98) 100%)",
          }} />
          {/* Top accent */}
          <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
            background: `linear-gradient(90deg,${tierColor} 0%,${tierColor}50 25%,transparent 60%)`,
            boxShadow: `0 0 14px ${tierColor}60`,
          }} />
          {/* Left glow bar */}
          <div className="absolute top-0 left-0 bottom-0 w-[2px]" style={{
            background: `linear-gradient(180deg,${tierColor} 0%,${tierColor}20 60%,transparent)`,
          }} />

          {/* Back button */}
          <button onClick={() => navigate(-1)}
            className="absolute top-6 left-6 flex items-center gap-2 font-mono text-[0.68rem] tracking-[3px] uppercase text-isle-text3 hover:text-isle-text1 transition-colors z-10">
            <ArrowLeft size={11} /> Back
          </button>

          {/* Tier watermark */}
          {profile.patreon_tier && profile.patreon_tier !== "none" && (
            <div className="absolute top-0 right-0 bottom-0 w-1/2 flex items-center justify-end pr-10 select-none pointer-events-none overflow-hidden">
              <span className="font-heading tracking-[10px] uppercase whitespace-nowrap"
                style={{ fontSize: "3.8rem", color: tierColor, opacity: 0.05 }}>
                {profile.patreon_tier.replace(/_/g, " ")}
              </span>
            </div>
          )}
        </div>

        {/* ── Profile content ── */}
        <div className="max-w-4xl mx-auto px-6 lg:px-8 pb-20">

          {/* Avatar + identity row */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-6 mb-8 relative -mt-12 sm:-mt-[72px]" style={{ zIndex: 2 }}>

            {/* Avatar */}
            <div className="relative flex-shrink-0">
              <div className="w-28 h-28 sm:w-36 sm:h-36 flex items-center justify-center overflow-hidden"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
                  background: `linear-gradient(145deg,${tierColor}20,rgba(8,12,6,0.9))`,
                  border: `2px solid ${tierColor}`,
                  boxShadow: `0 0 0 1px ${tierColor}18, 0 0 40px ${tierColor}35, 0 12px 40px rgba(0,0,0,0.7)`,
                }}>
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.username} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-heading text-5xl" style={{ color: tierColor }}>
                    {profile.username[0].toUpperCase()}
                  </span>
                )}
              </div>
              {/* Tier corner pip */}
              {tierColor !== "#555555" && (
                <div className="absolute bottom-0 right-0 w-6 h-6" style={{
                  background: tierColor,
                  clipPath: "polygon(100% 0, 100% 100%, 0 100%)",
                  boxShadow: `0 0 12px ${tierColor}80`,
                }} />
              )}
            </div>

            {/* Identity */}
            <div className="flex-1 min-w-0 pb-1">
              {/* Badges row */}
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {(profile as any).pack?.tag && (
                  <span className="font-mono text-[0.68rem] tracking-[2px] font-bold px-2 py-0.5"
                    style={{ background: "rgba(0,229,255,0.1)", color: "#00e5ff", border: "1px solid rgba(0,229,255,0.3)" }}>
                    [{(profile as any).pack.tag}]
                  </span>
                )}
                {roleBadge && (
                  <span className="font-mono text-[0.62rem] tracking-[2px] uppercase px-2 py-0.5"
                    style={{ background: `${roleBadge.color}15`, color: roleBadge.color, border: `1px solid ${roleBadge.color}30` }}>
                    {roleBadge.label}
                  </span>
                )}
                {profile.patreon_tier && profile.patreon_tier !== "none" && (
                  <span className="font-mono text-[0.62rem] tracking-[2px] uppercase px-2 py-0.5 capitalize"
                    style={{ background: `${tierColor}15`, color: tierColor, border: `1px solid ${tierColor}30` }}>
                    {profile.patreon_tier.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}
                  </span>
                )}
              </div>
              <h1 className="font-heading leading-none tracking-[4px] uppercase truncate"
                style={{
                  fontSize: "clamp(1.8rem,4vw,2.4rem)",
                  color: "var(--text-1)",
                  textShadow: tierColor !== "#555555" ? `0 0 50px ${tierColor}25` : "none",
                }}>
                {profile.username}
              </h1>
              <p className="font-mono text-[0.65rem] text-isle-text3 mt-1.5">
                Member since {new Date(profile.member_since).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </p>
              <p className="font-mono text-[0.63rem] mt-0.5 flex items-center gap-1.5">
                <span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{
                    background: isOnline ? "#4ade80" : "#555",
                    boxShadow: isOnline ? "0 0 6px #4ade80" : "none",
                  }}
                />
                <span style={{ color: isOnline ? "#4ade80" : "#666" }}>
                  {isOnline ? "Online now" : `Last seen ${timeAgo(profile.last_seen)}`}
                </span>
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 pb-1 flex-wrap">
              {isOwn ? (
                <button onClick={() => navigate("/settings")}
                  className="flex items-center gap-2 px-4 py-2.5 font-mono text-[0.72rem] tracking-[2px] uppercase border border-white/10 text-isle-text2 hover:border-isle-green/30 hover:text-isle-green transition-all"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
                  <Edit2 size={12} /> Edit Profile
                </button>
              ) : user && (
                <>
                  <button
                    disabled={addingFriend || friendStatus !== "none"}
                    onClick={async () => {
                      setAddingFriend(true);
                      try {
                        await friendsApi.request(username!);
                        setFriendStatus("sent");
                        toast.success("Friend request sent.");
                      } catch (err: any) {
                        const msg = err?.message ?? "";
                        if (msg.includes("already_friends"))  { setFriendStatus("friends"); toast.info("Already friends."); }
                        else if (msg.includes("request_exists")) { setFriendStatus("sent"); toast.info("Request already sent."); }
                        else toast.error("Could not send request.");
                      }
                      setAddingFriend(false);
                    }}
                    className="flex items-center gap-2 px-4 py-2.5 font-mono text-[0.72rem] tracking-[2px] uppercase font-bold transition-all disabled:opacity-80"
                    style={friendStatus === "none" ? {
                      background: "linear-gradient(135deg,#5aaa30,#4a8a22)",
                      color: "#000",
                      clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))",
                      boxShadow: "0 0 16px rgba(90,170,48,0.3)",
                    } : {
                      background: "rgba(90,170,48,0.1)",
                      color: "#5aaa30",
                      border: "1px solid rgba(90,170,48,0.3)",
                      clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                    }}>
                    {addingFriend
                      ? <Loader2 size={12} className="animate-spin" />
                      : friendStatus === "none" ? <UserPlus size={12} /> : <Check size={12} />}
                    {addingFriend ? "Sending..."
                      : friendStatus === "friends" ? "Friends"
                      : friendStatus === "sent" ? "Request Sent"
                      : "Add Friend"}
                  </button>
                  <button onClick={() => setShowReview(true)}
                    className="flex items-center gap-2 px-4 py-2.5 font-mono text-[0.72rem] tracking-[2px] uppercase transition-all hover:brightness-110"
                    style={{
                      background: "rgba(255,215,0,0.07)",
                      border: "1px solid rgba(255,215,0,0.3)",
                      color: "#ffd700",
                      clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                    }}>
                    <Star size={12} /> Review
                  </button>
                  <button onClick={() => setShowGift(true)}
                    className="flex items-center gap-2 px-4 py-2.5 font-mono text-[0.72rem] tracking-[2px] uppercase transition-all hover:brightness-110"
                    style={{
                      background: "rgba(90,170,48,0.07)",
                      border: "1px solid rgba(90,170,48,0.3)",
                      color: "#5aaa30",
                      clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                    }}>
                    <Gift size={12} /> Gift
                  </button>
                  <button onClick={() => setShowReport(true)}
                    className="flex items-center gap-2 px-3 py-2.5 font-mono text-[0.72rem] tracking-[2px] uppercase transition-all hover:brightness-110"
                    style={{
                      background: "rgba(255,68,68,0.06)",
                      border: "1px solid rgba(255,68,68,0.2)",
                      color: "rgba(255,68,68,0.6)",
                      clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                    }}>
                    <Flag size={12} />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* ── Stats row ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {([
              { label: "Total Sales",     value: profile.total_sales !== null ? String(profile.total_sales) : "—", color: "#d4520a",  Icon: ShoppingBag },
              { label: "Active Listings", value: String(listings.length),                                           color: "#00e5ff",  Icon: ShoppingBag },
              { label: "Avg Rating",      value: avgRating ?? "—",                                                  color: "#ffd700",  Icon: Star },
              { label: "Reviews",         value: String(reviews.length),                                            color: "#5aaa30",  Icon: MessageSquare },
            ]).map(({ label, value, color, Icon }) => (
              <div key={label} className="relative overflow-hidden p-4 group"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
                  background: `linear-gradient(140deg,${color}0e 0%,rgba(4,6,3,0.94) 65%)`,
                  border: `1px solid ${color}22`,
                }}>
                <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
                  background: `linear-gradient(90deg,${color}90,${color}20 50%,transparent)`,
                }} />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  style={{ background: `radial-gradient(ellipse 80% 80% at 0% 0%,${color}08 0%,transparent 70%)` }} />
                <div className="mb-2.5">
                  <div className="p-1.5 inline-flex" style={{ background: `${color}12`, border: `1px solid ${color}28` }}>
                    <Icon size={12} style={{ color }} />
                  </div>
                </div>
                <p className="font-heading text-[1.7rem] tracking-[2px] leading-none mb-1"
                  style={{ color, textShadow: `0 0 22px ${color}50` }}>
                  {value}
                </p>
                <p className="font-mono text-[0.6rem] tracking-[2.5px] uppercase" style={{ color: "rgba(255,255,255,0.28)" }}>
                  {label}
                </p>
              </div>
            ))}
          </div>

          {/* ── Achievements ── */}
          {(() => {
            const earned = ACHIEVEMENTS.filter(a => a.check(profile));
            if (earned.length === 0) return null;
            return (
              <div className="mb-8">
                <p className="font-mono text-[0.62rem] tracking-[4px] uppercase mb-3" style={{ color: "rgba(255,255,255,0.2)" }}>// Achievements</p>
                <div className="flex flex-wrap gap-2">
                  {earned.map(a => (
                    <div key={a.id} title={a.desc}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 transition-all cursor-default hover:-translate-y-0.5 hover:brightness-125"
                      style={{
                        background: `${a.color}0d`,
                        border: `1px solid ${a.color}28`,
                        clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
                      }}>
                      <span className="text-[0.85rem]">{a.icon}</span>
                      <span className="font-mono text-[0.6rem] tracking-[1px] uppercase" style={{ color: a.color }}>{a.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* ── Main content ── */}
          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6">

            {/* Left: bio + reviews */}
            <div className="lg:col-span-2 flex flex-col gap-5">

              {/* Bio */}
              <div className="relative overflow-hidden p-5"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)",
                  background: "rgba(4,6,3,0.93)",
                  border: `1px solid ${tierColor}22`,
                }}>
                <div className="absolute top-0 left-0 right-0 h-[1px]"
                  style={{ background: `linear-gradient(90deg,${tierColor}60,${tierColor}10 50%,transparent)` }} />
                <div className="absolute top-0 left-0 bottom-0 w-[2px]"
                  style={{ background: `linear-gradient(180deg,${tierColor}80,transparent 70%)` }} />
                <p className="font-mono text-[0.62rem] tracking-[4px] uppercase mb-3 pl-3"
                  style={{ color: tierColor === "#555555" ? "rgba(255,255,255,0.25)" : tierColor }}>
                  // About
                </p>
                {profile.bio ? (
                  <p className="font-mono text-[0.8rem] text-isle-text2 leading-relaxed pl-3">{profile.bio}</p>
                ) : (
                  <p className="font-mono text-[0.75rem] text-isle-text3 italic opacity-40 pl-3">
                    {isOwn ? "Add a bio in settings..." : "No bio yet."}
                  </p>
                )}
              </div>

              {/* Reviews */}
              <div className="flex-1 relative overflow-hidden"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)",
                  background: "rgba(4,6,3,0.93)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}>
                <div className="absolute top-0 left-0 right-0 h-[1px]"
                  style={{ background: "linear-gradient(90deg,rgba(255,255,255,0.08),transparent)" }} />

                <div className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="font-mono text-[0.62rem] tracking-[3px] uppercase text-isle-text3">
                        Reviews
                      </p>
                      {avgRating && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="font-heading text-[1.1rem] tracking-[1px]" style={{ color: "#ffd700" }}>{avgRating}</span>
                          <StarRating rating={parseFloat(avgRating)} size={10} />
                          <span className="font-mono text-[0.6rem] text-isle-text3">({reviews.length})</span>
                        </div>
                      )}
                    </div>
                    {user && !isOwn && (
                      <button onClick={() => setShowReview(true)}
                        className="flex items-center gap-1.5 font-mono text-[0.62rem] tracking-[2px] uppercase px-2.5 py-1.5 transition-all hover:brightness-110"
                        style={{ background: "rgba(255,215,0,0.07)", border: "1px solid rgba(255,215,0,0.22)", color: "#ffd700" }}>
                        + Review
                      </button>
                    )}
                  </div>

                  {reviews.length === 0 ? (
                    <p className="font-mono text-[0.72rem] text-isle-text3 opacity-40">No reviews yet.</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {reviews.map(review => {
                        const rc = TIER_COLOR[review.reviewer_tier] ?? "#555";
                        return (
                          <div key={review.id} className="p-3.5 relative overflow-hidden"
                            style={{
                              background: "rgba(255,255,255,0.02)",
                              border: "1px solid rgba(255,255,255,0.06)",
                            }}>
                            <div className="flex items-center gap-2.5 mb-2">
                              {/* Reviewer avatar */}
                              <div className="w-7 h-7 flex items-center justify-center flex-shrink-0 font-heading text-[0.8rem]"
                                style={{
                                  background: `${rc}18`,
                                  border: `1px solid ${rc}35`,
                                  color: rc,
                                  clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)",
                                }}>
                                {review.reviewer_username[0].toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <Link to={`/profile/${review.reviewer_username}`}
                                  className="font-mono text-[0.72rem] text-isle-text1 hover:text-isle-green transition-colors truncate block">
                                  {review.reviewer_username}
                                </Link>
                                <StarRating rating={review.rating} size={9} />
                              </div>
                              <span className="font-mono text-[0.58rem] text-isle-text3 flex-shrink-0">
                                {new Date(review.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                              </span>
                            </div>
                            {review.comment && (
                              <p className="font-mono text-[0.72rem] text-isle-text2 leading-relaxed italic pl-1"
                                style={{ borderLeft: `2px solid ${rc}30`, paddingLeft: "0.6rem" }}>
                                "{review.comment}"
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right: active listings */}
            <div className="lg:col-span-3">
              <div className="relative overflow-hidden"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
                  background: "rgba(4,6,3,0.93)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}>
                <div className="absolute top-0 left-0 right-0 h-[1px]"
                  style={{ background: "linear-gradient(90deg,rgba(212,82,10,0.3),rgba(212,82,10,0.05) 50%,transparent)" }} />

                <div className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <p className="font-mono text-[0.62rem] tracking-[3px] uppercase text-isle-text3">
                      Active Listings
                      {listings.length > 0 && (
                        <span className="ml-2" style={{ color: "#d4520a" }}>{listings.length}</span>
                      )}
                    </p>
                    <Link to="/marketplace"
                      className="font-mono text-[0.62rem] tracking-[2px] uppercase text-isle-green hover:brightness-110 transition-all flex items-center gap-1">
                      View All <ShoppingBag size={9} />
                    </Link>
                  </div>

                  {listings.length === 0 ? (
                    <div className="flex flex-col items-center py-8 gap-2">
                      <svg viewBox="0 0 120 60" width="90" height="45" style={{ opacity: 0.06 }}>
                        <path fill="#d4520a" d="M95,45 L90,30 C88,22 82,18 75,20 L65,22 C60,23 55,20 50,18 L35,14 C28,12 20,15 15,22 L10,30 L8,40 L15,42 L18,35 L22,42 L70,42 L73,35 L78,45 Z" />
                      </svg>
                      <p className="font-mono text-[0.68rem] tracking-[2px] uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>
                        No active listings
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {listings.slice(0, 8).map(l => {
                        const rc = RARITY_COLOR[l.rarity] ?? "#aaa";
                        return (
                          <div key={l.id} className="flex items-center gap-3 px-3 py-3 group relative overflow-hidden"
                            style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
                              style={{ background: `radial-gradient(ellipse 60% 100% at 0% 50%,${rc}06 0%,transparent 70%)` }} />
                            <div className="w-0.5 self-stretch flex-shrink-0" style={{ background: rc, opacity: 0.6, boxShadow: `0 0 4px ${rc}` }} />
                            <div className="flex-1 min-w-0 relative z-10">
                              <p className="font-mono text-[0.8rem] text-isle-text1 font-bold truncate">{l.species}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="font-mono text-[0.58rem] uppercase px-1.5 py-0.5"
                                  style={{ background: `${rc}15`, border: `1px solid ${rc}30`, color: rc }}>
                                  {l.rarity}
                                </span>
                                <span className="font-mono text-[0.6rem] text-isle-text3">Lv.{l.level}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0 relative z-10">
                              <FragmentIcon size={11} color="#d4520a" />
                              <span className="font-mono text-[0.82rem] font-bold" style={{ color: "#d4520a" }}>
                                {l.price.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      {listings.length > 8 && (
                        <p className="font-mono text-[0.62rem] tracking-[2px] uppercase text-center py-2"
                          style={{ color: "rgba(255,255,255,0.2)" }}>
                          +{listings.length - 8} more on marketplace
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── Trade History ── */}
          {tradesVisible && trades.length > 0 && (
            <div className="mt-6 relative overflow-hidden"
              style={{
                clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
                background: "rgba(4,6,3,0.93)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}>
              <div className="absolute top-0 left-0 right-0 h-[1px]"
                style={{ background: "linear-gradient(90deg,rgba(90,170,48,0.3),rgba(90,170,48,0.05) 50%,transparent)" }} />
              <div className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp size={12} className="text-isle-green" />
                  <p className="font-mono text-[0.62rem] tracking-[3px] uppercase text-isle-text3">
                    Recent Sales <span className="ml-1 text-isle-green">{trades.length}</span>
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {trades.map((t, i) => {
                    const rc = RARITY_COLOR[t.rarity] ?? "#aaa";
                    return (
                      <div key={i} className="flex items-center gap-3 px-3 py-2.5 relative overflow-hidden group"
                        style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                        <div className="w-0.5 self-stretch flex-shrink-0" style={{ background: rc, opacity: 0.7 }} />
                        <div className="flex-1 min-w-0">
                          <p className="font-mono text-[0.78rem] text-isle-text1 font-bold truncate">{t.dino_name ?? t.species}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono text-[0.56rem] uppercase px-1 py-0.5"
                              style={{ background: `${rc}15`, color: rc, border: `1px solid ${rc}30` }}>{t.rarity}</span>
                            <span className="font-mono text-[0.58rem] text-isle-text3">Lv.{t.level}</span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="font-mono text-[0.78rem] font-bold" style={{ color: "#5aaa30" }}>{t.price.toLocaleString()}</p>
                          <p className="font-mono text-[0.56rem] text-isle-text3 opacity-60">
                            {new Date(t.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
