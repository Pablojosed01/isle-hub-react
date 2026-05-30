import { useState, useEffect, useCallback } from "react";
import {
  Shield, Search, Gem, UserX, RotateCcw, AlertTriangle, Loader2,
  RefreshCw, Trash2, Megaphone, X, Users, ArrowUpDown, Wifi, WifiOff,
  Newspaper, Plus, Eye, EyeOff, Pencil, Egg, Check, Clock,
  Zap, MapPin, Activity, TrendingUp, Package, BarChart3, Filter,
  ListChecks, Calendar, Flag, BarChart2, Server,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import {
  adminApi, rconApi, newsApi, api, adminQuestsApi, adminEventsApi,
  adminReportsApi, pollsApi, serverStatusApi,
  type AdminUser, type AuditLog, type AdminListing,
  type AdminTransaction, type AdminPack, type NewsArticleAdmin,
  type AdminQuest, type ServerEvent, type AdminReport, type AdminPoll, type ServerStatus,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import { playRconSuccess, playRconFail, primeAudio } from "@/lib/sounds";

type Role = "user" | "vip" | "moderator" | "admin";
type Tier = "none" | "lone_survivor" | "pack_hunter" | "alpha" | "one_above_all";
type Tab = "overview" | "users" | "listings" | "packs" | "transactions" | "logs" | "news" | "dino_orders" | "teleport_log" | "quests" | "events" | "reports" | "polls" | "server_status";
type OrderFilter = "all" | "pending" | "fulfilled" | "cancelled";

interface DinoOrder {
  id: string;
  username: string;
  dino_name: string;
  mutations: string[];
  growth: number;
  total_cost: number;
  status: "pending" | "fulfilled" | "cancelled";
  notes: string | null;
  created_at: string;
}

interface TeleportEntry {
  id: string;
  username: string;
  destination_name: string;
  cost: number;
  steam_id: string | null;
  created_at: string;
}

type NewsType = "update" | "event" | "announcement";

const ROLE_COLOR: Record<string, string> = {
  user: "#666", vip: "#ffd700", moderator: "#00e5ff", admin: "#d4520a",
};
const TIER_COLOR: Record<string, string> = {
  none: "#444", lone_survivor: "#4ade80", pack_hunter: "#fb923c", alpha: "#f43f5e", one_above_all: "#ffd700",
};
const LOG_COLOR: Record<string, string> = {
  USER_BANNED: "#ff4444", USER_UNBANNED: "#4aaa4a", LISTING_REMOVED: "#ff4444",
  ROLE_CHANGE: "#d4520a", FRAGMENT_GRANT: "#ffd700", TIER_CHANGE: "#00e5ff",
  PACK_DISBANDED: "#ff4444", ANNOUNCEMENT: "#5aaa30",
};

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "overview",      label: "Overview",      icon: BarChart3   },
  { id: "users",         label: "Users",         icon: Users       },
  { id: "listings",      label: "Listings",      icon: Package     },
  { id: "packs",         label: "Packs",         icon: Shield      },
  { id: "transactions",  label: "Transactions",  icon: TrendingUp  },
  { id: "logs",          label: "Audit Log",     icon: Activity    },
  { id: "news",          label: "News",          icon: Newspaper   },
  { id: "dino_orders",   label: "Dino Orders",   icon: Egg         },
  { id: "teleport_log",  label: "Teleport Log",  icon: Zap         },
  { id: "quests",        label: "Quests",        icon: ListChecks  },
  { id: "events",        label: "Events",        icon: Calendar    },
  { id: "reports",       label: "Reports",       icon: Flag        },
  { id: "polls",         label: "Polls",         icon: BarChart2   },
  { id: "server_status", label: "Server Status", icon: Server      },
];

const NEWS_TYPE_COLOR: Record<string, string> = {
  update: "#00e5ff", event: "#5aaa30", announcement: "#ffd700",
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function StatCard({ label, value, color, sub, icon: Icon }: {
  label: string; value: string | number; color: string; sub?: string; icon: React.ElementType;
}) {
  return (
    <div className="relative p-5 overflow-hidden"
      style={{ background: `${color}06`, border: `1px solid ${color}20` }}>
      <div className="absolute top-0 left-0 right-0 h-[1px]" style={{ background: `linear-gradient(90deg, ${color}80 0%, transparent 80%)` }} />
      <div className="flex items-start justify-between mb-3">
        <p className="font-mono text-[0.67rem] tracking-[3px] uppercase" style={{ color: `${color}90` }}>{label}</p>
        <Icon size={13} style={{ color: `${color}60` }} />
      </div>
      <p className="font-heading text-[2rem] leading-none mb-1" style={{ color }}>{value}</p>
      {sub && <p className="font-mono text-[0.65rem] tracking-[1px] text-isle-text3">{sub}</p>}
    </div>
  );
}

export default function AdminPage() {
  const [tab, setTab]       = useState<Tab>("overview");
  const [search, setSearch] = useState("");
  const [users, setUsers]   = useState<AdminUser[]>([]);
  const [logs,  setLogs]    = useState<AuditLog[]>([]);
  const [listings, setListings]       = useState<AdminListing[]>([]);
  const [transactions, setTx]         = useState<AdminTransaction[]>([]);
  const [packs, setPacks]             = useState<AdminPack[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState(false);

  // News state
  const [news, setNews]               = useState<NewsArticleAdmin[]>([]);
  const [newsModal, setNewsModal]     = useState<NewsArticleAdmin | null | "new">(null);
  const [newsTitle,  setNewsTitle]    = useState("");
  const [newsBody,   setNewsBody]     = useState("");
  const [newsType,   setNewsType]     = useState<NewsType>("update");
  const [newsImage,  setNewsImage]    = useState("");
  const [newsPublished, setNewsPublished] = useState(false);
  const [newsSaving, setNewsSaving]   = useState(false);

  // Dino orders
  const [dinoOrders, setDinoOrders]   = useState<DinoOrder[]>([]);
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [orderSearch, setOrderSearch] = useState("");

  // Teleport log
  const [teleportLog, setTeleportLog] = useState<TeleportEntry[]>([]);

  // Quests
  const [quests, setQuests]             = useState<AdminQuest[]>([]);
  const [questModal, setQuestModal]     = useState<AdminQuest | "new" | null>(null);
  const [questForm, setQuestForm]       = useState<Omit<AdminQuest, "id">>({
    title: "", description: null, type: "daily", rarity: "common",
    reward_fragments: 50, objective_type: "", objective_count: 1, active: true,
  });
  const [questSaving, setQuestSaving]   = useState(false);

  // Events
  const [events, setEvents]             = useState<ServerEvent[]>([]);
  const [eventModal, setEventModal]     = useState<ServerEvent | "new" | null>(null);
  const [eventForm, setEventForm]       = useState<Omit<ServerEvent, "id">>({
    title: "", description: null, type: "event",
    starts_at: new Date().toISOString().slice(0, 16),
    ends_at: null, image_url: null, active: true,
  });
  const [eventSaving, setEventSaving]   = useState(false);

  // Reports
  const [reports, setReports]           = useState<AdminReport[]>([]);
  const [reportNote, setReportNote]     = useState<Record<string, string>>({});
  const [reportSaving, setReportSaving] = useState<string | null>(null);

  // Polls
  const [polls, setPolls]               = useState<AdminPoll[]>([]);
  const [pollModal, setPollModal]       = useState<boolean>(false);
  const [pollTitle, setPollTitle]       = useState("");
  const [pollDesc, setPollDesc]         = useState("");
  const [pollOptions, setPollOptions]   = useState(["", ""]);
  const [pollEndsAt, setPollEndsAt]     = useState("");
  const [pollSaving, setPollSaving]     = useState(false);

  // Server status
  const [srvStatus, setSrvStatus]       = useState<ServerStatus | null>(null);
  const [srvForm, setSrvForm]           = useState({ is_online: false, player_count: 0, max_players: 100, map_name: "", note: "" });
  const [srvSaving, setSrvSaving]       = useState(false);

  // Grant modal
  const [grantUser,   setGrantUser]   = useState<AdminUser | null>(null);
  const [grantAmount, setGrantAmount] = useState("");
  const [granting, setGranting]       = useState(false);

  // RCON ping
  const [rconResult, setRconResult]       = useState<{ ok: boolean; response: string } | null>(null);
  const [rconPinging, setRconPinging]     = useState(false);

  function openNewsModal(article: NewsArticleAdmin | "new") {
    if (article === "new") {
      setNewsTitle(""); setNewsBody(""); setNewsType("update"); setNewsImage(""); setNewsPublished(false);
    } else {
      setNewsTitle(article.title); setNewsBody(article.body);
      setNewsType(article.type as NewsType); setNewsImage(article.image_url ?? "");
      setNewsPublished(article.published);
    }
    setNewsModal(article);
  }

  async function saveNews() {
    if (!newsTitle.trim() || !newsBody.trim()) return;
    setNewsSaving(true);
    try {
      if (newsModal === "new") {
        const created = await newsApi.create({ title: newsTitle, body: newsBody, type: newsType, image_url: newsImage || undefined, published: newsPublished });
        setNews(prev => [{ ...created, published: newsPublished } as NewsArticleAdmin, ...prev]);
        toast.success("Article created.");
      } else if (newsModal) {
        await newsApi.update(newsModal.id, { title: newsTitle, body: newsBody, type: newsType, image_url: newsImage || undefined, published: newsPublished });
        const patched: NewsArticleAdmin = { ...newsModal, title: newsTitle, body: newsBody, type: newsType, image_url: newsImage || null, published: newsPublished };
        setNews(prev => prev.map(a => a.id === patched.id ? patched : a));
        toast.success("Article updated.");
      }
      setNewsModal(null);
    } catch { toast.error("Failed to save article."); }
    setNewsSaving(false);
  }

  async function togglePublish(article: NewsArticleAdmin) {
    setBusy(b => ({ ...b, [`news-${article.id}`]: true }));
    try {
      await newsApi.update(article.id, { published: !article.published });
      setNews(prev => prev.map(a => a.id === article.id ? { ...a, published: !a.published } : a));
    } catch { toast.error("Failed to update article."); }
    setBusy(b => ({ ...b, [`news-${article.id}`]: false }));
  }

  async function deleteNews(id: string) {
    setBusy(b => ({ ...b, [`news-del-${id}`]: true }));
    try {
      await newsApi.delete(id);
      setNews(prev => prev.filter(a => a.id !== id));
      toast.success("Article deleted.");
    } catch { toast.error("Failed to delete article."); }
    setBusy(b => ({ ...b, [`news-del-${id}`]: false }));
  }

  async function pingRcon() {
    primeAudio();
    setRconPinging(true); setRconResult(null);
    try {
      const res = await rconApi.ping();
      setRconResult(res);
      if (res.ok) playRconSuccess(); else playRconFail();
    } catch (err: any) {
      setRconResult({ ok: false, response: err?.message ?? "Connection failed" });
      playRconFail();
    }
    setRconPinging(false);
  }

  // Announce modal
  const [showAnnounce, setShowAnnounce]   = useState(false);
  const [annTitle, setAnnTitle]           = useState("");
  const [annBody, setAnnBody]             = useState("");
  const [annHref, setAnnHref]             = useState("");
  const [announcing, setAnnouncing]       = useState(false);

  const [busy, setBusy] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    try {
      const [u, l, li, tx, pk, nw, orders, tlog, qs, evs, reps, pls, srv] = await Promise.all([
        adminApi.users(), adminApi.logs(), adminApi.listings(),
        adminApi.transactions(), adminApi.packs(), newsApi.adminList(),
        api.get<DinoOrder[]>("/dino-shop/orders").catch(() => [] as DinoOrder[]),
        api.get<TeleportEntry[]>("/teleport/log").catch(() => [] as TeleportEntry[]),
        adminQuestsApi.list().catch(() => [] as AdminQuest[]),
        adminEventsApi.list().catch(() => [] as ServerEvent[]),
        adminReportsApi.list().catch(() => [] as AdminReport[]),
        pollsApi.all().catch(() => [] as AdminPoll[]),
        serverStatusApi.get().catch(() => null),
      ]);
      setUsers(u); setLogs(l); setListings(li); setTx(tx); setPacks(pk); setNews(nw);
      setDinoOrders(orders); setTeleportLog(tlog); setQuests(qs); setEvents(evs);
      setReports(reps); setPolls(pls);
      if (srv) { setSrvStatus(srv); setSrvForm({ is_online: srv.is_online, player_count: srv.player_count, max_players: srv.max_players, map_name: srv.map_name, note: srv.note ?? "" }); }
    } catch { setError(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = users.filter(u =>
    !search || u.username.toLowerCase().includes(search.toLowerCase())
  );

  const filteredOrders = dinoOrders.filter(o => {
    if (orderFilter !== "all" && o.status !== orderFilter) return false;
    if (orderSearch && !o.username.toLowerCase().includes(orderSearch.toLowerCase()) &&
        !o.dino_name.toLowerCase().includes(orderSearch.toLowerCase())) return false;
    return true;
  });

  const pendingOrders = dinoOrders.filter(o => o.status === "pending");
  const totalFossils  = users.reduce((sum, u) => sum + (u.fragments ?? 0), 0);

  async function changeRole(id: string, role: string) {
    setBusy(b => ({ ...b, [`role-${id}`]: true }));
    try {
      await adminApi.changeRole(id, role);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role } : u));
    } catch { toast.error("Failed to change role."); }
    setBusy(b => ({ ...b, [`role-${id}`]: false }));
  }

  async function changeTier(id: string, tier: string) {
    setBusy(b => ({ ...b, [`tier-${id}`]: true }));
    try {
      await adminApi.setTier(id, tier);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, patreon_tier: tier } : u));
    } catch { toast.error("Failed to change tier."); }
    setBusy(b => ({ ...b, [`tier-${id}`]: false }));
  }

  async function toggleBan(id: string) {
    setBusy(b => ({ ...b, [`ban-${id}`]: true }));
    try {
      const { banned } = await adminApi.toggleBan(id);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, banned } : u));
    } catch { toast.error("Failed to toggle ban."); }
    setBusy(b => ({ ...b, [`ban-${id}`]: false }));
  }

  async function grantFragments() {
    if (!grantUser || !grantAmount) return;
    const amount = Number(grantAmount);
    if (!amount || amount < 1) return;
    setGranting(true);
    try {
      const { newBalance } = await adminApi.grantFragments(grantUser.id, amount);
      setUsers(prev => prev.map(u => u.id === grantUser.id ? { ...u, fragments: newBalance } : u));
      toast.success(`Granted ${amount.toLocaleString()} Fossils to ${grantUser.username}.`);
      setGrantUser(null); setGrantAmount("");
    } catch { toast.error("Failed to grant Fossils."); }
    setGranting(false);
  }

  async function removeListing(id: string) {
    setBusy(b => ({ ...b, [`list-${id}`]: true }));
    try {
      await adminApi.removeListing(id);
      setListings(prev => prev.filter(l => l.id !== id));
    } catch { toast.error("Failed to remove listing."); }
    setBusy(b => ({ ...b, [`list-${id}`]: false }));
  }

  async function disbandPack(id: string, tag: string) {
    setBusy(b => ({ ...b, [`pack-${id}`]: true }));
    try {
      await adminApi.disbandPack(id);
      setPacks(prev => prev.filter(p => p.id !== id));
      toast.success(`Pack [${tag}] disbanded.`);
    } catch { toast.error("Failed to disband pack."); }
    setBusy(b => ({ ...b, [`pack-${id}`]: false }));
  }

  async function sendAnnouncement() {
    if (!annTitle.trim() || !annBody.trim()) return;
    setAnnouncing(true);
    try {
      const { sent } = await adminApi.announce(annTitle, annBody, annHref || undefined);
      toast.success(`Announcement sent to ${sent} users.`);
      setShowAnnounce(false); setAnnTitle(""); setAnnBody(""); setAnnHref("");
    } catch { toast.error("Failed to send announcement."); }
    setAnnouncing(false);
  }

  function openQuestModal(q: AdminQuest | "new") {
    if (q === "new") {
      setQuestForm({ title: "", description: null, type: "daily", rarity: "common", reward_fragments: 50, objective_type: "", objective_count: 1, active: true });
    } else {
      setQuestForm({ title: q.title, description: q.description, type: q.type, rarity: q.rarity, reward_fragments: q.reward_fragments, objective_type: q.objective_type, objective_count: q.objective_count, active: q.active });
    }
    setQuestModal(q);
  }

  async function saveQuest() {
    if (!questForm.title.trim() || !questForm.objective_type.trim()) return;
    setQuestSaving(true);
    try {
      if (questModal === "new") {
        const created = await adminQuestsApi.create(questForm);
        setQuests(prev => [created, ...prev]);
        toast.success("Quest created.");
      } else if (questModal) {
        const updated = await adminQuestsApi.update(questModal.id, questForm);
        setQuests(prev => prev.map(q => q.id === (questModal as AdminQuest).id ? updated : q));
        toast.success("Quest updated.");
      }
      setQuestModal(null);
    } catch { toast.error("Failed to save quest."); }
    setQuestSaving(false);
  }

  async function deleteQuest(id: string) {
    setBusy(b => ({ ...b, [`quest-del-${id}`]: true }));
    try {
      await adminQuestsApi.delete(id);
      setQuests(prev => prev.filter(q => q.id !== id));
      toast.success("Quest deleted.");
    } catch { toast.error("Failed to delete quest."); }
    setBusy(b => ({ ...b, [`quest-del-${id}`]: false }));
  }

  function openEventModal(e: ServerEvent | "new") {
    if (e === "new") {
      const now = new Date(); now.setMinutes(0, 0, 0);
      const end = new Date(now); end.setDate(end.getDate() + 7);
      setEventForm({ title: "", description: null, type: "event", starts_at: now.toISOString().slice(0, 16), ends_at: end.toISOString().slice(0, 16), image_url: null, active: true });
    } else {
      setEventForm({ title: e.title, description: e.description, type: e.type, starts_at: e.starts_at.slice(0, 16), ends_at: e.ends_at?.slice(0, 16) ?? null, image_url: e.image_url, active: e.active });
    }
    setEventModal(e);
  }

  async function saveEvent() {
    if (!eventForm.title.trim() || !eventForm.starts_at) return;
    setEventSaving(true);
    try {
      if (eventModal === "new") {
        const created = await adminEventsApi.create({ ...eventForm, starts_at: new Date(eventForm.starts_at).toISOString(), ends_at: eventForm.ends_at ? new Date(eventForm.ends_at).toISOString() : null });
        setEvents(prev => [created, ...prev]);
        toast.success("Event created.");
      } else if (eventModal) {
        const updated = await adminEventsApi.update((eventModal as ServerEvent).id, { ...eventForm, starts_at: new Date(eventForm.starts_at).toISOString(), ends_at: eventForm.ends_at ? new Date(eventForm.ends_at).toISOString() : null });
        setEvents(prev => prev.map(e => e.id === (eventModal as ServerEvent).id ? updated : e));
        toast.success("Event updated.");
      }
      setEventModal(null);
    } catch { toast.error("Failed to save event."); }
    setEventSaving(false);
  }

  async function deleteEvent(id: string) {
    setBusy(b => ({ ...b, [`event-del-${id}`]: true }));
    try {
      await adminEventsApi.delete(id);
      setEvents(prev => prev.filter(e => e.id !== id));
      toast.success("Event deleted.");
    } catch { toast.error("Failed to delete event."); }
    setBusy(b => ({ ...b, [`event-del-${id}`]: false }));
  }

  return (
    <AppLayout>
      {/* Grant modal */}
      {grantUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => { if (!granting) { setGrantUser(null); setGrantAmount(""); } }} />
          <div className="relative z-10 w-full max-w-sm p-8"
            style={{ clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)", background: "#111", border: "1px solid rgba(212,82,10,0.3)" }}>
            <p className="font-mono text-[0.72rem] tracking-[4px] uppercase text-isle-text3 mb-4">// Grant Fossils</p>
            <p className="font-mono text-[0.94rem] text-isle-text1 mb-4">
              To: <span className="text-isle-green">{grantUser.username}</span>
            </p>
            <input type="number" value={grantAmount} onChange={e => setGrantAmount(e.target.value)}
              placeholder="Amount..." min={1} max={1000000}
              className="w-full bg-isle-bg3 border border-white/10 px-4 py-2.5 font-mono text-[0.9rem] text-isle-text1 outline-none focus:border-isle-green/30 mb-4"
              style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
            <div className="flex gap-3">
              <button onClick={() => { setGrantUser(null); setGrantAmount(""); }} disabled={granting}
                className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 disabled:opacity-40">Cancel</button>
              <button onClick={grantFragments} disabled={granting || !grantAmount}
                className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black bg-isle-green clip-btn disabled:opacity-40 flex items-center justify-center gap-2">
                {granting && <Loader2 size={12} className="animate-spin" />}Grant
              </button>
            </div>
          </div>
        </div>
      )}

      {/* News create/edit modal */}
      {newsModal !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/75" onClick={() => { if (!newsSaving) setNewsModal(null); }} />
          <div className="relative z-10 w-full max-w-xl p-8 overflow-y-auto max-h-[90vh]"
            style={{ clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)", background: "#111", border: "1px solid rgba(0,229,255,0.2)" }}>
            <button onClick={() => setNewsModal(null)} disabled={newsSaving} className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 disabled:opacity-40"><X size={15} /></button>
            <p className="font-mono text-[0.72rem] tracking-[4px] uppercase text-isle-text3 mb-1">// Admin</p>
            <p className="font-heading text-[1.2rem] tracking-[3px] uppercase text-isle-text1 mb-6">
              {newsModal === "new" ? "New Article" : "Edit Article"}
            </p>
            <div className="flex flex-col gap-4">
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Title</label>
                <input value={newsTitle} onChange={e => setNewsTitle(e.target.value.slice(0, 120))} placeholder="Article title..."
                  className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.85rem] text-isle-text1 outline-none focus:border-isle-green/30"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Type</label>
                  <select value={newsType} onChange={e => setNewsType(e.target.value as NewsType)}
                    className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none cursor-pointer"
                    style={{ color: NEWS_TYPE_COLOR[newsType], clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
                    {(["update","event","announcement"] as NewsType[]).map(t => (
                      <option key={t} value={t} style={{ background: "#111", color: NEWS_TYPE_COLOR[t] }}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-0.5">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <div className={cn("w-10 h-5 rounded-full transition-colors relative", newsPublished ? "bg-isle-green/70" : "bg-white/10")}
                      onClick={() => setNewsPublished(p => !p)}>
                      <div className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform", newsPublished ? "translate-x-5" : "translate-x-0.5")} />
                    </div>
                    <span className="font-mono text-[0.75rem] tracking-[1px] uppercase text-isle-text2">Published</span>
                  </label>
                </div>
              </div>
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Image URL <span className="opacity-50">(optional)</span></label>
                <input value={newsImage} onChange={e => setNewsImage(e.target.value)} placeholder="https://..."
                  className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Body</label>
                <textarea value={newsBody} onChange={e => setNewsBody(e.target.value)} rows={8} placeholder="Article content..."
                  className="w-full bg-isle-bg3 border border-white/10 px-3 py-2 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30 resize-y"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div className="flex gap-3 mt-2">
                <button onClick={() => setNewsModal(null)} disabled={newsSaving}
                  className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 disabled:opacity-40">Cancel</button>
                <button onClick={saveNews} disabled={newsSaving || !newsTitle.trim() || !newsBody.trim()}
                  className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black bg-isle-green clip-btn disabled:opacity-40 flex items-center justify-center gap-2">
                  {newsSaving && <Loader2 size={12} className="animate-spin" />}
                  {newsModal === "new" ? "Create" : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Announce modal */}
      {showAnnounce && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => { if (!announcing) setShowAnnounce(false); }} />
          <div className="relative z-10 w-full max-w-md p-8"
            style={{ clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)", background: "#111", border: "1px solid rgba(90,170,48,0.3)" }}>
            <button onClick={() => setShowAnnounce(false)} disabled={announcing} className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 disabled:opacity-40"><X size={15} /></button>
            <p className="font-mono text-[0.72rem] tracking-[4px] uppercase text-isle-text3 mb-1">// Broadcast</p>
            <p className="font-heading text-[1.2rem] tracking-[3px] uppercase text-isle-text1 mb-6">Global Announcement</p>
            <div className="flex flex-col gap-4">
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Title</label>
                <input value={annTitle} onChange={e => setAnnTitle(e.target.value.slice(0, 80))} placeholder="Announcement title..."
                  className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.85rem] text-isle-text1 outline-none focus:border-isle-green/30"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Message</label>
                <textarea value={annBody} onChange={e => setAnnBody(e.target.value.slice(0, 200))} rows={3} placeholder="Message body..."
                  className="w-full bg-isle-bg3 border border-white/10 px-3 py-2 font-mono text-[0.85rem] text-isle-text1 outline-none focus:border-isle-green/30 resize-none"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Link <span className="opacity-50">(optional)</span></label>
                <input value={annHref} onChange={e => setAnnHref(e.target.value)} placeholder="/marketplace"
                  className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.85rem] text-isle-text1 outline-none focus:border-isle-green/30"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div className="flex gap-3 mt-2">
                <button onClick={() => setShowAnnounce(false)} disabled={announcing}
                  className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 disabled:opacity-40">Cancel</button>
                <button onClick={sendAnnouncement} disabled={announcing || !annTitle.trim() || !annBody.trim()}
                  className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black bg-isle-green clip-btn disabled:opacity-40 flex items-center justify-center gap-2">
                  {announcing && <Loader2 size={12} className="animate-spin" />}Send to All
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quest create/edit modal */}
      {questModal !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/75" onClick={() => { if (!questSaving) setQuestModal(null); }} />
          <div className="relative z-10 w-full max-w-xl p-8 overflow-y-auto max-h-[90vh]"
            style={{ clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)", background: "#111", border: "1px solid rgba(90,170,48,0.25)" }}>
            <button onClick={() => setQuestModal(null)} disabled={questSaving} className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 disabled:opacity-40"><X size={15} /></button>
            <p className="font-mono text-[0.72rem] tracking-[4px] uppercase text-isle-text3 mb-1">// Quests</p>
            <p className="font-heading text-[1.2rem] tracking-[3px] uppercase text-isle-text1 mb-6">
              {questModal === "new" ? "New Quest" : "Edit Quest"}
            </p>
            <div className="flex flex-col gap-4">
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Title</label>
                <input value={questForm.title} onChange={e => setQuestForm(f => ({ ...f, title: e.target.value.slice(0, 80) }))}
                  placeholder="Quest title..." className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.85rem] text-isle-text1 outline-none focus:border-isle-green/30"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Description <span className="opacity-50">(optional)</span></label>
                <input value={questForm.description ?? ""} onChange={e => setQuestForm(f => ({ ...f, description: e.target.value || null }))}
                  placeholder="Short description..." className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Type</label>
                  <select value={questForm.type} onChange={e => setQuestForm(f => ({ ...f, type: e.target.value as any }))}
                    className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none cursor-pointer"
                    style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
                    {["daily","weekly","permanent"].map(t => <option key={t} value={t} style={{ background: "#111" }}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Rarity</label>
                  <select value={questForm.rarity} onChange={e => setQuestForm(f => ({ ...f, rarity: e.target.value }))}
                    className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none cursor-pointer"
                    style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
                    {["common","uncommon","rare","legendary"].map(r => <option key={r} value={r} style={{ background: "#111" }}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Objective Type</label>
                  <input value={questForm.objective_type} onChange={e => setQuestForm(f => ({ ...f, objective_type: e.target.value }))}
                    placeholder="e.g. checkin, buy_listing..." className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30"
                    style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
                </div>
                <div>
                  <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Objective Count</label>
                  <input type="number" min={1} value={questForm.objective_count} onChange={e => setQuestForm(f => ({ ...f, objective_count: Math.max(1, Number(e.target.value)) }))}
                    className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30"
                    style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
                </div>
              </div>
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Reward (Fossils)</label>
                <input type="number" min={1} value={questForm.reward_fragments} onChange={e => setQuestForm(f => ({ ...f, reward_fragments: Math.max(1, Number(e.target.value)) }))}
                  className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <div className={cn("w-10 h-5 rounded-full transition-colors relative", questForm.active ? "bg-isle-green/70" : "bg-white/10")}
                    onClick={() => setQuestForm(f => ({ ...f, active: !f.active }))}>
                    <div className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform", questForm.active ? "translate-x-5" : "translate-x-0.5")} />
                  </div>
                  <span className="font-mono text-[0.75rem] tracking-[1px] uppercase text-isle-text2">Active</span>
                </label>
              </div>
              <div className="flex gap-3 mt-2">
                <button onClick={() => setQuestModal(null)} disabled={questSaving}
                  className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 disabled:opacity-40">Cancel</button>
                <button onClick={saveQuest} disabled={questSaving || !questForm.title.trim() || !questForm.objective_type.trim()}
                  className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black bg-isle-green clip-btn disabled:opacity-40 flex items-center justify-center gap-2">
                  {questSaving && <Loader2 size={12} className="animate-spin" />}
                  {questModal === "new" ? "Create" : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Event create/edit modal */}
      {eventModal !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/75" onClick={() => { if (!eventSaving) setEventModal(null); }} />
          <div className="relative z-10 w-full max-w-xl p-8 overflow-y-auto max-h-[90vh]"
            style={{ clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)", background: "#111", border: "1px solid rgba(0,229,255,0.2)" }}>
            <button onClick={() => setEventModal(null)} disabled={eventSaving} className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 disabled:opacity-40"><X size={15} /></button>
            <p className="font-mono text-[0.72rem] tracking-[4px] uppercase text-isle-text3 mb-1">// Events</p>
            <p className="font-heading text-[1.2rem] tracking-[3px] uppercase text-isle-text1 mb-6">
              {eventModal === "new" ? "New Event" : "Edit Event"}
            </p>
            <div className="flex flex-col gap-4">
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Title</label>
                <input value={eventForm.title} onChange={e => setEventForm(f => ({ ...f, title: e.target.value.slice(0, 100) }))}
                  placeholder="Event title..." className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.85rem] text-isle-text1 outline-none focus:border-isle-green/30"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Description <span className="opacity-50">(optional)</span></label>
                <textarea value={eventForm.description ?? ""} onChange={e => setEventForm(f => ({ ...f, description: e.target.value || null }))} rows={3}
                  placeholder="Event description..." className="w-full bg-isle-bg3 border border-white/10 px-3 py-2 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30 resize-y"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Type</label>
                <select value={eventForm.type} onChange={e => setEventForm(f => ({ ...f, type: e.target.value as any }))}
                  className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none cursor-pointer"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
                  {["event","season","double_xp","tournament","maintenance","other"].map(t => (
                    <option key={t} value={t} style={{ background: "#111" }}>{t.replace(/_/g," ")}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Starts At</label>
                  <input type="datetime-local" value={eventForm.starts_at} onChange={e => setEventForm(f => ({ ...f, starts_at: e.target.value }))}
                    className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30"
                    style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)", colorScheme: "dark" }} />
                </div>
                <div>
                  <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Ends At <span className="opacity-50">(optional)</span></label>
                  <input type="datetime-local" value={eventForm.ends_at ?? ""} onChange={e => setEventForm(f => ({ ...f, ends_at: e.target.value || null }))}
                    className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30"
                    style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)", colorScheme: "dark" }} />
                </div>
              </div>
              <div>
                <label className="font-mono text-[0.7rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">Image URL <span className="opacity-50">(optional)</span></label>
                <input value={eventForm.image_url ?? ""} onChange={e => setEventForm(f => ({ ...f, image_url: e.target.value || null }))}
                  placeholder="https://..." className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.82rem] text-isle-text1 outline-none focus:border-isle-green/30"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <div className={cn("w-10 h-5 rounded-full transition-colors relative", eventForm.active ? "bg-isle-green/70" : "bg-white/10")}
                    onClick={() => setEventForm(f => ({ ...f, active: !f.active }))}>
                    <div className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform", eventForm.active ? "translate-x-5" : "translate-x-0.5")} />
                  </div>
                  <span className="font-mono text-[0.75rem] tracking-[1px] uppercase text-isle-text2">Active / Visible</span>
                </label>
              </div>
              <div className="flex gap-3 mt-2">
                <button onClick={() => setEventModal(null)} disabled={eventSaving}
                  className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 disabled:opacity-40">Cancel</button>
                <button onClick={saveEvent} disabled={eventSaving || !eventForm.title.trim()}
                  className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black bg-isle-green clip-btn disabled:opacity-40 flex items-center justify-center gap-2">
                  {eventSaving && <Loader2 size={12} className="animate-spin" />}
                  {eventModal === "new" ? "Create" : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Page header ── */}
      <div className="relative mb-8 overflow-hidden px-7 py-6"
        style={{
          clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
          background: "linear-gradient(125deg, rgba(212,82,10,0.09) 0%, rgba(6,9,4,0.92) 60%)",
          border: "1px solid rgba(212,82,10,0.15)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg, #d4520a 0%, #e87a28 20%, rgba(212,82,10,0.15) 60%, transparent 100%)", boxShadow: "0 0 14px rgba(212,82,10,0.45)" }} />
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Shield size={18} className="text-isle-green" />
            <div>
              <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-0.5" style={{ color: "#5aaa30" }}>// Restricted Area</p>
              <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.6rem, 2.5vw, 2.2rem)", color: "var(--text-1)" }}>Admin Panel</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={pingRcon} disabled={rconPinging}
              className="flex items-center gap-2 px-4 py-2 font-mono text-[0.72rem] tracking-[2px] uppercase transition-all disabled:opacity-40"
              style={{ border: "1px solid rgba(0,229,255,0.25)", color: "#00e5ff" }}>
              {rconPinging ? <Loader2 size={12} className="animate-spin" /> : <Wifi size={12} />}
              RCON Ping
            </button>
            <button onClick={() => setShowAnnounce(true)}
              className="flex items-center gap-2 px-4 py-2 font-mono text-[0.72rem] tracking-[2px] uppercase text-black bg-isle-green hover:brightness-110 transition-all"
              style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
              <Megaphone size={12} /> Announce
            </button>
            <button onClick={load} disabled={loading} className="p-2 text-isle-text3 hover:text-isle-text1 transition-colors disabled:opacity-40">
              <RefreshCw size={14} className={cn(loading && "animate-spin")} />
            </button>
          </div>
        </div>
      </div>

      {/* RCON result */}
      {rconResult && (
        <div className="mb-6 px-4 py-3 font-mono text-[0.78rem] flex items-start gap-3"
          style={{ background: rconResult.ok ? "rgba(90,170,48,0.07)" : "rgba(255,68,68,0.07)", border: `1px solid ${rconResult.ok ? "rgba(90,170,48,0.25)" : "rgba(255,68,68,0.25)"}` }}>
          {rconResult.ok ? <Wifi size={13} style={{ color: "#5aaa30", flexShrink: 0, marginTop: 1 }} /> : <WifiOff size={13} style={{ color: "#ff4444", flexShrink: 0, marginTop: 1 }} />}
          <div>
            <span style={{ color: rconResult.ok ? "#5aaa30" : "#ff4444" }}>{rconResult.ok ? "RCON CONNECTED" : "RCON FAILED"}</span>
            {rconResult.response && <pre className="mt-1 text-isle-text3 text-[0.72rem] whitespace-pre-wrap break-all">{rconResult.response || "(empty response)"}</pre>}
          </div>
          <button onClick={() => setRconResult(null)} className="ml-auto text-isle-text3 hover:text-isle-text1"><X size={12} /></button>
        </div>
      )}

      {error ? (
        <div className="py-20 text-center" style={{ border: "1px solid rgba(255,68,68,0.15)", background: "rgba(255,68,68,0.03)" }}>
          <AlertTriangle size={20} className="mx-auto mb-3 opacity-40" style={{ color: "#ff4444" }} />
          <p className="font-mono text-[0.81rem] tracking-[3px] uppercase" style={{ color: "#ff4444" }}>Failed to load admin data</p>
          <button onClick={load} className="mt-4 px-4 py-2 font-mono text-[0.72rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 hover:text-isle-text1 transition-colors">
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="py-20 flex items-center justify-center"><Loader2 size={20} className="animate-spin text-isle-text3" /></div>
      ) : (
        <>
          {/* Tabs */}
          <div className="flex gap-0 mb-6 overflow-x-auto" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            {TABS.map(t => {
              const Icon = t.icon;
              return (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 font-mono text-[0.73rem] tracking-[1.5px] uppercase transition-all duration-150 whitespace-nowrap",
                    tab === t.id
                      ? "text-isle-green border-b-2 border-isle-green bg-isle-green/[0.04]"
                      : "text-isle-text3 hover:text-isle-text1 border-b-2 border-transparent"
                  )}>
                  <Icon size={11} />
                  {t.label}
                  {t.id === "dino_orders" && pendingOrders.length > 0 && (
                    <span className="font-mono text-[0.6rem] px-1.5 py-0.5 font-bold"
                      style={{ background: "rgba(251,191,36,0.15)", color: "#fbbf24", border: "1px solid rgba(251,191,36,0.3)" }}>
                      {pendingOrders.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ── Overview ── */}
          {tab === "overview" && (
            <div className="flex flex-col gap-6">
              {/* Pending orders alert */}
              {pendingOrders.length > 0 && (
                <div className="flex items-center justify-between px-5 py-4 gap-4"
                  style={{ background: "rgba(251,191,36,0.05)", border: "1px solid rgba(251,191,36,0.25)" }}>
                  <div className="flex items-center gap-3">
                    <Clock size={14} style={{ color: "#fbbf24", flexShrink: 0 }} />
                    <div>
                      <p className="font-mono text-[0.78rem] font-bold" style={{ color: "#fbbf24" }}>
                        {pendingOrders.length} Dino Order{pendingOrders.length !== 1 ? "s" : ""} Awaiting Fulfillment
                      </p>
                      <p className="font-mono text-[0.69rem] text-isle-text3 mt-0.5">
                        {pendingOrders.map(o => o.dino_name).slice(0, 3).join(", ")}
                        {pendingOrders.length > 3 && ` +${pendingOrders.length - 3} more`}
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setTab("dino_orders")}
                    className="flex-shrink-0 flex items-center gap-2 px-3 py-2 font-mono text-[0.69rem] tracking-[1.5px] uppercase transition-colors"
                    style={{ border: "1px solid rgba(251,191,36,0.3)", color: "#fbbf24" }}>
                    View Orders
                  </button>
                </div>
              )}

              {/* Key metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <StatCard label="Total Users"    value={users.length}                                        color="#d4520a" icon={Users}     />
                <StatCard label="Banned"         value={users.filter(u => u.banned).length}                 color="#ff4444" icon={UserX}     />
                <StatCard label="Patreon"        value={users.filter(u => u.patreon_tier !== "none").length} color="#ffd700" icon={Gem}       />
                <StatCard label="Active Packs"   value={packs.length}                                        color="#00e5ff" icon={Shield}    />
                <StatCard label="Pending Orders" value={pendingOrders.length}                                color="#fbbf24" icon={Egg}       />
                <StatCard label="Fossils in Eco" value={totalFossils.toLocaleString()}                       color="#5aaa30" icon={TrendingUp} />
              </div>

              {/* Two-column: recent logs + recent transactions */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Recent audit log */}
                <div style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                  <div className="flex items-center justify-between px-5 py-3"
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
                    <div className="flex items-center gap-2">
                      <Activity size={11} className="text-isle-text3" />
                      <span className="font-mono text-[0.69rem] tracking-[2px] uppercase text-isle-text3">Recent Audit Log</span>
                    </div>
                    <button onClick={() => setTab("logs")} className="font-mono text-[0.63rem] tracking-[1.5px] uppercase text-isle-text3 hover:text-isle-text1 transition-colors">View All</button>
                  </div>
                  {logs.slice(0, 7).map((log, i) => {
                    const color = LOG_COLOR[log.action] ?? "#d4520a";
                    return (
                      <div key={log.id} className="flex items-center gap-3 px-5 py-3 hover:bg-white/[0.02] transition-colors"
                        style={{ borderBottom: i < Math.min(logs.length, 7) - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                        <span className="font-mono text-[0.58rem] tracking-[1px] uppercase px-1.5 py-0.5 flex-shrink-0 whitespace-nowrap"
                          style={{ background: `${color}12`, color, border: `1px solid ${color}20` }}>
                          {log.action.replace(/_/g," ")}
                        </span>
                        <span className="font-mono text-[0.72rem] text-isle-text2 flex-1 truncate">
                          <span className="text-isle-green">{log.actor_username}</span>
                          {log.target_username && <> → <span className="text-isle-text1">{log.target_username}</span></>}
                        </span>
                        <span className="font-mono text-[0.63rem] text-isle-text3 flex-shrink-0">{timeAgo(log.created_at)}</span>
                      </div>
                    );
                  })}
                  {logs.length === 0 && (
                    <p className="px-5 py-6 font-mono text-[0.75rem] text-isle-text3">No audit logs yet.</p>
                  )}
                </div>

                {/* Recent transactions */}
                <div style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                  <div className="flex items-center justify-between px-5 py-3"
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
                    <div className="flex items-center gap-2">
                      <TrendingUp size={11} className="text-isle-text3" />
                      <span className="font-mono text-[0.69rem] tracking-[2px] uppercase text-isle-text3">Recent Transactions</span>
                    </div>
                    <button onClick={() => setTab("transactions")} className="font-mono text-[0.63rem] tracking-[1.5px] uppercase text-isle-text3 hover:text-isle-text1 transition-colors">View All</button>
                  </div>
                  {transactions.slice(0, 7).map((tx, i) => {
                    const positive = tx.delta > 0;
                    return (
                      <div key={tx.id} className="flex items-center gap-3 px-5 py-3 hover:bg-white/[0.02] transition-colors"
                        style={{ borderBottom: i < Math.min(transactions.length, 7) - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                        <span className="font-mono text-[0.81rem] font-bold flex-shrink-0 w-16 text-right"
                          style={{ color: positive ? "#5aaa30" : "#ff4444" }}>
                          {positive ? "+" : ""}{tx.delta.toLocaleString()}
                        </span>
                        <div className="flex-1 min-w-0">
                          <span className="font-mono text-[0.72rem] text-isle-text2 truncate block">
                            <Link to={`/profile/${tx.username}`} className="text-isle-text1 hover:text-isle-green transition-colors">{tx.username}</Link>
                            <span className="text-isle-text3"> · {tx.reason}</span>
                          </span>
                        </div>
                        <span className="font-mono text-[0.63rem] text-isle-text3 flex-shrink-0">{timeAgo(tx.createdAt)}</span>
                      </div>
                    );
                  })}
                  {transactions.length === 0 && (
                    <p className="px-5 py-6 font-mono text-[0.75rem] text-isle-text3">No transactions yet.</p>
                  )}
                </div>
              </div>

              {/* Patreon tier breakdown */}
              <div style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <div className="flex items-center gap-2 px-5 py-3"
                  style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
                  <Gem size={11} className="text-isle-text3" />
                  <span className="font-mono text-[0.69rem] tracking-[2px] uppercase text-isle-text3">Patreon Tier Breakdown</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 divide-x divide-white/[0.05]">
                  {([
                    ["none",          "No Tier",       "#444"],
                    ["lone_survivor", "Lone Survivor",  "#4ade80"],
                    ["pack_hunter",   "Pack Hunter",    "#fb923c"],
                    ["alpha",         "Alpha",          "#f43f5e"],
                    ["one_above_all", "One Above All",  "#ffd700"],
                  ] as [string,string,string][]).map(([tier, label, color]) => {
                    const count = users.filter(u => (u.patreon_tier ?? "none") === tier).length;
                    return (
                      <div key={tier} className="px-5 py-4 text-center">
                        <p className="font-heading text-[1.5rem]" style={{ color }}>{count}</p>
                        <p className="font-mono text-[0.62rem] tracking-[1px] uppercase mt-0.5" style={{ color: `${color}80` }}>{label}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── Users ── */}
          {tab === "users" && (
            <>
              <div className="mb-4">
                <div className="relative max-w-sm">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-isle-text3" />
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users..."
                    className="w-full bg-isle-bg3 border border-white/10 pl-8 pr-4 py-2.5 font-mono text-[0.81rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors"
                    style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
                </div>
              </div>
              <div className="overflow-x-auto" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <table className="w-full min-w-[860px]">
                  <thead>
                    <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.02)" }}>
                      {["Username", "Role", "Tier", "Fossils", "Steam", "Discord", "Joined", "Actions"].map(h => (
                        <th key={h} className="text-left px-4 py-3 font-mono text-[0.69rem] tracking-[2px] uppercase text-isle-text3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={8} className="px-4 py-8 text-center font-mono text-[0.78rem] text-isle-text3">No users found</td></tr>
                    ) : filtered.map((u, i) => (
                      <tr key={u.id}
                        className={cn("hover:bg-white/[0.02] transition-colors", u.banned && "opacity-50")}
                        style={{ borderBottom: i < filtered.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {u.banned && <AlertTriangle size={11} style={{ color: "#ff4444" }} />}
                            <Link to={`/profile/${u.username}`} className="font-mono text-[0.85rem] text-isle-text1 hover:text-isle-green transition-colors">
                              {u.username}
                            </Link>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {busy[`role-${u.id}`] ? <Loader2 size={12} className="animate-spin text-isle-text3" /> : (
                            <select value={u.role} onChange={e => changeRole(u.id, e.target.value as Role)}
                              className="bg-transparent border border-white/10 px-2 py-1 font-mono text-[0.75rem] tracking-[1px] uppercase cursor-pointer outline-none"
                              style={{ color: ROLE_COLOR[u.role] ?? "#666" }}>
                              {(["user","vip","moderator","admin"] as Role[]).map(r => (
                                <option key={r} value={r} style={{ background: "#111", color: ROLE_COLOR[r] }}>{r}</option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {busy[`tier-${u.id}`] ? <Loader2 size={12} className="animate-spin text-isle-text3" /> : (
                            <select value={u.patreon_tier} onChange={e => changeTier(u.id, e.target.value as Tier)}
                              className="bg-transparent border border-white/10 px-2 py-1 font-mono text-[0.75rem] tracking-[1px] uppercase cursor-pointer outline-none capitalize"
                              style={{ color: TIER_COLOR[u.patreon_tier] ?? "#444" }}>
                              {([
                                ["none","No Tier"],["lone_survivor","Lone Survivor"],
                                ["pack_hunter","Pack Hunter"],["alpha","Alpha"],["one_above_all","One Above All"],
                              ] as [Tier,string][]).map(([t,label]) => (
                                <option key={t} value={t} style={{ background: "#111", color: TIER_COLOR[t] }}>{label}</option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-[0.81rem] text-isle-green">{u.fragments.toLocaleString()}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-[0.69rem] text-isle-text3">{u.steam_id ? "✓" : "—"}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-[0.69rem] text-isle-text3">{u.discord_id ? "✓" : "—"}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-[0.69rem] text-isle-text3">
                            {new Date(u.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button onClick={() => setGrantUser(u)} className="p-1.5 text-isle-text3 hover:text-isle-green transition-colors" title="Grant Fossils">
                              <Gem size={12} />
                            </button>
                            {busy[`ban-${u.id}`] ? <Loader2 size={12} className="animate-spin text-isle-text3" /> : (
                              <button onClick={() => toggleBan(u.id)}
                                className={cn("p-1.5 transition-colors", u.banned ? "text-isle-green hover:text-isle-green/70" : "text-isle-text3 hover:text-isle-red")}
                                title={u.banned ? "Unban" : "Ban"}>
                                {u.banned ? <RotateCcw size={12} /> : <UserX size={12} />}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ── Listings ── */}
          {tab === "listings" && (
            listings.length === 0 ? (
              <div className="py-16 text-center" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <Package size={24} className="mx-auto mb-3 opacity-20 text-isle-text3" />
                <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No active listings</p>
              </div>
            ) : (
              <div className="overflow-x-auto" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <table className="w-full min-w-[600px]">
                  <thead>
                    <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.02)" }}>
                      {["Species", "Rarity", "Lvl", "Price", "Seller", "Listed", ""].map(h => (
                        <th key={h} className="text-left px-4 py-3 font-mono text-[0.69rem] tracking-[2px] uppercase text-isle-text3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {listings.map((l, i) => (
                      <tr key={l.id} className="hover:bg-white/[0.02] transition-colors"
                        style={{ borderBottom: i < listings.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                        <td className="px-4 py-3 font-mono text-[0.85rem] text-isle-text1">{l.species}</td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-[0.75rem] capitalize"
                            style={{ color: l.rarity === "legendary" ? "#ffd700" : l.rarity === "rare" ? "#00e5ff" : "#888" }}>
                            {l.rarity}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[0.78rem] text-isle-text2">{l.level}</td>
                        <td className="px-4 py-3 font-mono text-[0.81rem] text-isle-green">{l.price.toLocaleString()}</td>
                        <td className="px-4 py-3">
                          <Link to={`/profile/${l.seller}`} className="font-mono text-[0.78rem] text-isle-text2 hover:text-isle-green transition-colors">
                            {l.seller}
                          </Link>
                        </td>
                        <td className="px-4 py-3 font-mono text-[0.69rem] text-isle-text3">{timeAgo(l.createdAt)}</td>
                        <td className="px-4 py-3">
                          {busy[`list-${l.id}`] ? <Loader2 size={12} className="animate-spin text-isle-text3" /> : (
                            <button onClick={() => removeListing(l.id)} className="p-1.5 text-isle-text3 hover:text-isle-red transition-colors" title="Remove listing">
                              <Trash2 size={12} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* ── Packs ── */}
          {tab === "packs" && (
            packs.length === 0 ? (
              <div className="py-16 text-center" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <Shield size={24} className="mx-auto mb-3 opacity-20 text-isle-text3" />
                <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No packs yet</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {packs.map(pack => {
                  const memberCount = pack.pack_members?.[0]?.count ?? 0;
                  return (
                    <div key={pack.id} className="flex items-center gap-4 px-5 py-4"
                      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
                      <div className="px-2 py-1.5 font-mono text-[0.75rem] font-bold tracking-[2px] flex-shrink-0"
                        style={{ background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.25)", color: "#00e5ff" }}>
                        [{pack.tag}]
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-[0.88rem] font-bold text-isle-text1">{pack.name}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="font-mono text-[0.65rem] text-isle-text3">
                            Leader: <Link to={`/profile/${pack.leader?.username}`} className="text-isle-text2 hover:text-isle-green transition-colors">{pack.leader?.username}</Link>
                          </span>
                          <span className="font-mono text-[0.65rem] text-isle-text3">
                            <Users size={9} className="inline mr-1" />{memberCount} members
                          </span>
                          <span className="font-mono text-[0.65rem] text-isle-text3">
                            Created {timeAgo(pack.created_at)}
                          </span>
                        </div>
                      </div>
                      {busy[`pack-${pack.id}`] ? <Loader2 size={12} className="animate-spin text-isle-text3 flex-shrink-0" /> : (
                        <button onClick={() => disbandPack(pack.id, pack.tag)}
                          className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 font-mono text-[0.69rem] tracking-[1px] uppercase text-isle-red border border-isle-red/20 hover:bg-isle-red/5 transition-colors">
                          <Trash2 size={10} /> Disband
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          )}

          {/* ── Transactions ── */}
          {tab === "transactions" && (
            transactions.length === 0 ? (
              <div className="py-16 text-center" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <TrendingUp size={24} className="mx-auto mb-3 opacity-20 text-isle-text3" />
                <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No transactions yet</p>
              </div>
            ) : (
              <div style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <div className="flex items-center gap-3 px-5 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
                  <ArrowUpDown size={11} className="text-isle-text3" />
                  <span className="font-mono text-[0.69rem] tracking-[2px] uppercase text-isle-text3">
                    {transactions.length} transactions (latest 100)
                  </span>
                </div>
                {transactions.map((tx, i) => {
                  const positive = tx.delta > 0;
                  return (
                    <div key={tx.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/[0.02] transition-colors"
                      style={{ borderBottom: i < transactions.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                      <span className="font-mono text-[0.88rem] font-bold flex-shrink-0 w-20 text-right"
                        style={{ color: positive ? "#5aaa30" : "#ff4444" }}>
                        {positive ? "+" : ""}{tx.delta.toLocaleString()}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="font-mono text-[0.78rem] text-isle-text2">
                          <Link to={`/profile/${tx.username}`} className="text-isle-text1 hover:text-isle-green transition-colors">{tx.username}</Link>
                          {" · "}{tx.reason}
                        </span>
                      </div>
                      <span className="font-mono text-[0.65rem] text-isle-text3 flex-shrink-0">{timeAgo(tx.createdAt)}</span>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {/* ── Audit Log ── */}
          {tab === "logs" && (
            logs.length === 0 ? (
              <div className="py-16 text-center" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <Activity size={24} className="mx-auto mb-3 opacity-20 text-isle-text3" />
                <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No audit logs yet</p>
              </div>
            ) : (
              <div style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                {logs.map((log, i) => {
                  const color = LOG_COLOR[log.action] ?? "#d4520a";
                  return (
                    <div key={log.id} className="flex items-center gap-4 px-5 py-4 hover:bg-white/[0.02] transition-colors"
                      style={{ borderBottom: i < logs.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                      <span className="font-mono text-[0.62rem] tracking-[1.5px] uppercase px-2 py-1 flex-shrink-0"
                        style={{ background: `${color}15`, color }}>
                        {log.action}
                      </span>
                      <span className="font-mono text-[0.75rem] text-isle-text2 flex-1 truncate">
                        <span className="text-isle-green">{log.actor_username}</span>
                        {log.target_username && <>{" → "}<span className="text-isle-text1">{log.target_username}</span></>}
                        {" · "}{log.detail}
                      </span>
                      <span className="font-mono text-[0.69rem] text-isle-text3 flex-shrink-0">{timeAgo(log.created_at)}</span>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {/* ── Dino Orders ── */}
          {tab === "dino_orders" && (
            <>
              {/* Filter bar */}
              <div className="flex items-center gap-3 mb-4 flex-wrap">
                <div className="flex items-center gap-1 p-1" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  {(["all","pending","fulfilled","cancelled"] as OrderFilter[]).map(f => (
                    <button key={f} onClick={() => setOrderFilter(f)}
                      className={cn(
                        "px-3 py-1.5 font-mono text-[0.67rem] tracking-[1.5px] uppercase transition-all duration-150",
                        orderFilter === f
                          ? f === "pending" ? "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30"
                            : f === "fulfilled" ? "bg-green-500/15 text-green-400 border border-green-500/30"
                            : f === "cancelled" ? "bg-red-500/15 text-red-400 border border-red-500/30"
                            : "bg-white/8 text-isle-text1 border border-white/15"
                          : "text-isle-text3 hover:text-isle-text1 border border-transparent"
                      )}>
                      {f}
                      {f !== "all" && (
                        <span className="ml-1.5 opacity-70">({dinoOrders.filter(o => o.status === f).length})</span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="relative flex-1 max-w-xs">
                  <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-isle-text3" />
                  <input value={orderSearch} onChange={e => setOrderSearch(e.target.value)} placeholder="Search orders..."
                    className="w-full bg-isle-bg3 border border-white/10 pl-8 pr-3 py-2 font-mono text-[0.78rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors"
                    style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
                </div>
                <span className="font-mono text-[0.67rem] tracking-[1.5px] uppercase text-isle-text3 ml-auto">
                  {filteredOrders.length} order{filteredOrders.length !== 1 ? "s" : ""}
                </span>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="py-16 text-center" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                  <Egg size={24} className="mx-auto mb-3 opacity-20" style={{ color: "#4ade80" }} />
                  <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No orders match</p>
                </div>
              ) : (
                <div className="flex flex-col gap-0" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                  {filteredOrders.map((order, i) => {
                    const statusColor = order.status === "fulfilled" ? "#5aaa30" : order.status === "cancelled" ? "#ff4444" : "#fbbf24";
                    const StatusIcon = order.status === "fulfilled" ? Check : order.status === "cancelled" ? X : Clock;
                    return (
                      <div key={order.id} className="flex items-start gap-4 px-5 py-4 hover:bg-white/[0.02] transition-colors"
                        style={{ borderBottom: i < filteredOrders.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                        <div className="flex-shrink-0 pt-1">
                          <div className="w-6 h-6 flex items-center justify-center" style={{ background: `${statusColor}12`, border: `1px solid ${statusColor}25` }}>
                            <StatusIcon size={11} style={{ color: statusColor }} />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="font-mono text-[0.88rem] font-bold text-isle-text1">{order.dino_name}</span>
                            <span className="font-mono text-[0.63rem] tracking-[1px] uppercase px-1.5 py-0.5"
                              style={{ background: `${statusColor}12`, color: statusColor, border: `1px solid ${statusColor}22` }}>
                              {order.status}
                            </span>
                          </div>
                          <p className="font-mono text-[0.72rem] text-isle-text2 mt-0.5">
                            By: <span className="text-isle-green">{order.username}</span>
                            {" · "}{order.growth}% growth
                            {" · "}<span className="text-isle-green">{order.total_cost.toLocaleString()}</span> Fossils
                          </p>
                          {order.mutations.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {order.mutations.map(m => (
                                <span key={m} className="font-mono text-[0.62rem] tracking-[1px] uppercase px-1.5 py-0.5"
                                  style={{ background: "rgba(90,170,48,0.08)", border: "1px solid rgba(90,170,48,0.2)", color: "rgba(90,170,48,0.7)" }}>
                                  {m.replace(/_/g, " ")}
                                </span>
                              ))}
                            </div>
                          )}
                          {order.notes && (
                            <p className="font-mono text-[0.69rem] text-isle-text3 mt-1 italic">"{order.notes}"</p>
                          )}
                          <p className="font-mono text-[0.63rem] text-isle-text3 mt-1">{timeAgo(order.created_at)}</p>
                        </div>
                        {order.status === "pending" && (
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {busy[`order-${order.id}`] ? <Loader2 size={12} className="animate-spin text-isle-text3" /> : (
                              <>
                                <button
                                  onClick={async () => {
                                    setBusy(b => ({ ...b, [`order-${order.id}`]: true }));
                                    try {
                                      await api.patch(`/dino-shop/orders/${order.id}`, { status: "fulfilled" });
                                      setDinoOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: "fulfilled" } : o));
                                      toast.success("Order fulfilled.");
                                    } catch { toast.error("Failed to update order."); }
                                    setBusy(b => ({ ...b, [`order-${order.id}`]: false }));
                                  }}
                                  className="flex items-center gap-1.5 px-3 py-2 font-mono text-[0.69rem] tracking-[1px] uppercase transition-colors hover:bg-green-500/5"
                                  style={{ border: "1px solid rgba(90,170,48,0.3)", color: "#5aaa30" }}>
                                  <Check size={10} /> Fulfill
                                </button>
                                <button
                                  onClick={async () => {
                                    setBusy(b => ({ ...b, [`order-${order.id}`]: true }));
                                    try {
                                      await api.patch(`/dino-shop/orders/${order.id}`, { status: "cancelled" });
                                      setDinoOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: "cancelled" } : o));
                                      toast.success("Order cancelled (Fossils refunded).");
                                    } catch { toast.error("Failed to cancel order."); }
                                    setBusy(b => ({ ...b, [`order-${order.id}`]: false }));
                                  }}
                                  className="flex items-center gap-1.5 px-3 py-2 font-mono text-[0.69rem] tracking-[1px] uppercase transition-colors hover:bg-red-500/5"
                                  style={{ border: "1px solid rgba(255,68,68,0.2)", color: "#ff4444" }}>
                                  <X size={10} /> Cancel
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── News ── */}
          {tab === "news" && (
            <>
              <div className="flex items-center justify-between mb-5">
                <p className="font-mono text-[0.72rem] tracking-[3px] uppercase text-isle-text3">
                  {news.length} article{news.length !== 1 ? "s" : ""}
                </p>
                <button onClick={() => openNewsModal("new")}
                  className="flex items-center gap-2 px-4 py-2 font-mono text-[0.72rem] tracking-[2px] uppercase text-black bg-isle-green hover:brightness-110 transition-all"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
                  <Plus size={12} /> New Article
                </button>
              </div>

              {news.length === 0 ? (
                <div className="py-16 text-center" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                  <Newspaper size={24} className="mx-auto text-isle-text3 mb-3 opacity-30" />
                  <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No articles yet</p>
                </div>
              ) : (
                <div className="flex flex-col gap-0" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                  {news.map((a, i) => {
                    const typeColor = NEWS_TYPE_COLOR[a.type] ?? "#888";
                    return (
                      <div key={a.id} className="flex items-center gap-4 px-5 py-4 hover:bg-white/[0.02] transition-colors"
                        style={{ borderBottom: i < news.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                        <span className="font-mono text-[0.6rem] tracking-[2px] uppercase px-2 py-1 flex-shrink-0"
                          style={{ background: `${typeColor}15`, color: typeColor, border: `1px solid ${typeColor}25` }}>
                          {a.type}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className={cn("font-mono text-[0.85rem] truncate", a.published ? "text-isle-text1" : "text-isle-text3")}>
                            {a.title}
                          </p>
                          <p className="font-mono text-[0.65rem] text-isle-text3 mt-0.5">
                            {a.published ? <span className="text-isle-green">Published</span> : <span className="opacity-60">Draft</span>}
                            {" · "}{timeAgo(a.created_at)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {busy[`news-${a.id}`] ? <Loader2 size={12} className="animate-spin text-isle-text3" /> : (
                            <button onClick={() => togglePublish(a)}
                              className="p-1.5 transition-colors"
                              style={{ color: a.published ? "#5aaa30" : "#555" }}
                              title={a.published ? "Unpublish" : "Publish"}>
                              {a.published ? <Eye size={12} /> : <EyeOff size={12} />}
                            </button>
                          )}
                          <button onClick={() => openNewsModal(a)}
                            className="p-1.5 text-isle-text3 hover:text-isle-text1 transition-colors" title="Edit">
                            <Pencil size={12} />
                          </button>
                          {busy[`news-del-${a.id}`] ? <Loader2 size={12} className="animate-spin text-isle-text3" /> : (
                            <button onClick={() => deleteNews(a.id)}
                              className="p-1.5 text-isle-text3 hover:text-isle-red transition-colors" title="Delete">
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── Quests ── */}
          {tab === "quests" && (
            <>
              <div className="flex items-center justify-between mb-5">
                <p className="font-mono text-[0.72rem] tracking-[3px] uppercase text-isle-text3">
                  {quests.length} quest{quests.length !== 1 ? "s" : ""} · {quests.filter(q => q.active).length} active
                </p>
                <button onClick={() => openQuestModal("new")}
                  className="flex items-center gap-2 px-4 py-2 font-mono text-[0.72rem] tracking-[2px] uppercase text-black bg-isle-green hover:brightness-110 transition-all"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
                  <Plus size={12} /> New Quest
                </button>
              </div>
              {quests.length === 0 ? (
                <div className="py-16 text-center" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                  <ListChecks size={24} className="mx-auto mb-3 opacity-20 text-isle-text3" />
                  <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No quests yet</p>
                </div>
              ) : (
                <div className="flex flex-col gap-0" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                  {quests.map((q, i) => {
                    const rarityColor: Record<string, string> = { common: "#888", uncommon: "#4ade80", rare: "#00e5ff", legendary: "#ffd700" };
                    const typeColor: Record<string, string> = { daily: "#5aaa30", weekly: "#00e5ff", permanent: "#d4520a" };
                    const rc = rarityColor[q.rarity] ?? "#888";
                    const tc = typeColor[q.type] ?? "#888";
                    return (
                      <div key={q.id} className="flex items-center gap-4 px-5 py-4 hover:bg-white/[0.02] transition-colors"
                        style={{ borderBottom: i < quests.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none", opacity: q.active ? 1 : 0.45 }}>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="font-mono text-[0.58rem] tracking-[1px] uppercase px-1.5 py-0.5" style={{ background: `${tc}12`, color: tc, border: `1px solid ${tc}22` }}>{q.type}</span>
                          <span className="font-mono text-[0.58rem] tracking-[1px] uppercase px-1.5 py-0.5" style={{ background: `${rc}12`, color: rc, border: `1px solid ${rc}22` }}>{q.rarity}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-mono text-[0.85rem] text-isle-text1 truncate">{q.title}</p>
                          <p className="font-mono text-[0.66rem] text-isle-text3 mt-0.5">
                            {q.objective_type} × {q.objective_count} · <span style={{ color: "#5aaa30" }}>{q.reward_fragments.toLocaleString()} Fossils</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button onClick={() => openQuestModal(q)}
                            className="p-1.5 text-isle-text3 hover:text-isle-text1 transition-colors"><Pencil size={12} /></button>
                          <button onClick={async () => {
                            setBusy(b => ({ ...b, [`quest-toggle-${q.id}`]: true }));
                            try {
                              const updated = await adminQuestsApi.update(q.id, { active: !q.active });
                              setQuests(prev => prev.map(x => x.id === q.id ? updated : x));
                            } catch { toast.error("Failed."); }
                            setBusy(b => ({ ...b, [`quest-toggle-${q.id}`]: false }));
                          }} className="p-1.5 transition-colors" title={q.active ? "Deactivate" : "Activate"}
                            style={{ color: q.active ? "#5aaa30" : "#555" }}>
                            {busy[`quest-toggle-${q.id}`] ? <Loader2 size={11} className="animate-spin" /> : (q.active ? <Eye size={12} /> : <EyeOff size={12} />)}
                          </button>
                          {busy[`quest-del-${q.id}`] ? <Loader2 size={12} className="animate-spin text-isle-text3" /> : (
                            <button onClick={() => deleteQuest(q.id)}
                              className="p-1.5 text-isle-text3 hover:text-red-400 transition-colors"><Trash2 size={12} /></button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── Events ── */}
          {tab === "events" && (
            <>
              <div className="flex items-center justify-between mb-5">
                <p className="font-mono text-[0.72rem] tracking-[3px] uppercase text-isle-text3">
                  {events.length} event{events.length !== 1 ? "s" : ""} · {events.filter(e => e.active).length} active
                </p>
                <button onClick={() => openEventModal("new")}
                  className="flex items-center gap-2 px-4 py-2 font-mono text-[0.72rem] tracking-[2px] uppercase text-black bg-isle-green hover:brightness-110 transition-all"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
                  <Plus size={12} /> New Event
                </button>
              </div>
              {events.length === 0 ? (
                <div className="py-16 text-center" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                  <Calendar size={24} className="mx-auto mb-3 opacity-20 text-isle-text3" />
                  <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No events yet</p>
                </div>
              ) : (
                <div className="flex flex-col gap-0" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                  {events.map((ev, i) => {
                    const evTypeColor: Record<string, string> = { event: "#5aaa30", season: "#ffd700", double_xp: "#00e5ff", tournament: "#d4520a", maintenance: "#ff4444", other: "#888" };
                    const tc = evTypeColor[ev.type] ?? "#888";
                    const now = Date.now();
                    const starts = new Date(ev.starts_at).getTime();
                    const ends   = ev.ends_at ? new Date(ev.ends_at).getTime() : null;
                    const ongoing = starts <= now && (!ends || ends > now);
                    const past    = ends !== null && ends <= now;
                    return (
                      <div key={ev.id} className="flex items-start gap-4 px-5 py-4 hover:bg-white/[0.02] transition-colors"
                        style={{ borderBottom: i < events.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none", opacity: ev.active && !past ? 1 : 0.45 }}>
                        <span className="font-mono text-[0.58rem] tracking-[1px] uppercase px-1.5 py-0.5 flex-shrink-0 mt-1"
                          style={{ background: `${tc}12`, color: tc, border: `1px solid ${tc}22` }}>
                          {ev.type.replace(/_/g," ")}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-mono text-[0.88rem] text-isle-text1">{ev.title}</p>
                            {ongoing && <span className="font-mono text-[0.55rem] tracking-[1px] uppercase px-1.5 py-0.5" style={{ background: "rgba(90,170,48,0.12)", color: "#5aaa30", border: "1px solid rgba(90,170,48,0.25)" }}>LIVE</span>}
                            {past && <span className="font-mono text-[0.55rem] tracking-[1px] uppercase px-1.5 py-0.5" style={{ background: "rgba(255,255,255,0.04)", color: "#555" }}>ENDED</span>}
                          </div>
                          <p className="font-mono text-[0.66rem] text-isle-text3 mt-0.5">
                            {new Date(ev.starts_at).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                            {ev.ends_at && <> → {new Date(ev.ends_at).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}</>}
                          </p>
                          {ev.description && <p className="font-mono text-[0.69rem] text-isle-text3 mt-0.5 truncate">{ev.description}</p>}
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button onClick={() => openEventModal(ev)}
                            className="p-1.5 text-isle-text3 hover:text-isle-text1 transition-colors"><Pencil size={12} /></button>
                          {busy[`event-del-${ev.id}`] ? <Loader2 size={12} className="animate-spin text-isle-text3" /> : (
                            <button onClick={() => deleteEvent(ev.id)}
                              className="p-1.5 text-isle-text3 hover:text-red-400 transition-colors"><Trash2 size={12} /></button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── Teleport Log ── */}
          {tab === "teleport_log" && (
            teleportLog.length === 0 ? (
              <div className="py-16 text-center" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <Zap size={24} className="mx-auto mb-3 opacity-20 text-isle-text3" />
                <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No teleports yet</p>
              </div>
            ) : (
              <div style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <div className="flex items-center gap-3 px-5 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
                  <Zap size={11} className="text-isle-text3" />
                  <span className="font-mono text-[0.69rem] tracking-[2px] uppercase text-isle-text3">
                    {teleportLog.length} teleports (latest 100)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px]">
                    <thead>
                      <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.01)" }}>
                        {["Player", "Destination", "Cost", "Steam ID", "Time"].map(h => (
                          <th key={h} className="text-left px-5 py-3 font-mono text-[0.67rem] tracking-[2px] uppercase text-isle-text3">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {teleportLog.map((entry, i) => (
                        <tr key={entry.id} className="hover:bg-white/[0.02] transition-colors"
                          style={{ borderBottom: i < teleportLog.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                          <td className="px-5 py-3">
                            <Link to={`/profile/${entry.username}`} className="font-mono text-[0.82rem] text-isle-text1 hover:text-isle-green transition-colors">
                              {entry.username}
                            </Link>
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2">
                              <MapPin size={10} style={{ color: "#d4520a" }} />
                              <span className="font-mono text-[0.78rem] text-isle-text2">{entry.destination_name}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            {entry.cost === 0 ? (
                              <span className="font-mono text-[0.75rem] text-isle-green">Free</span>
                            ) : (
                              <span className="font-mono text-[0.75rem] text-isle-text2">{entry.cost.toLocaleString()}</span>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <span className="font-mono text-[0.67rem] text-isle-text3">{entry.steam_id ?? "—"}</span>
                          </td>
                          <td className="px-5 py-3">
                            <span className="font-mono text-[0.67rem] text-isle-text3">{timeAgo(entry.created_at)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          )}
        </>
      )}

      {/* ── Reports ── */}
      {tab === "reports" && (
        <div>
          <p className="font-mono text-[0.65rem] tracking-[3px] uppercase text-isle-text3 mb-4">{reports.length} report{reports.length !== 1 ? "s" : ""}</p>
          {reports.length === 0 ? (
            <div className="py-16 text-center" style={{ border: "1px dashed rgba(255,255,255,0.07)" }}>
              <Flag size={24} className="mx-auto mb-3 opacity-20 text-isle-text3" />
              <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No reports</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {reports.map(r => {
                const STATUS_COLOR: Record<string, string> = { pending: "#ffd700", reviewed: "#00e5ff", resolved: "#5aaa30", dismissed: "#555" };
                const color = STATUS_COLOR[r.status] ?? "#888";
                return (
                  <div key={r.id} style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.02)" }}>
                    <div className="px-5 py-4">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-[0.6rem] tracking-[2px] uppercase px-1.5 py-0.5"
                              style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
                              {r.status}
                            </span>
                            <span className="font-mono text-[0.62rem] text-isle-text3 uppercase tracking-[1px]">{r.reason}</span>
                          </div>
                          <p className="font-mono text-[0.78rem] text-isle-text1">
                            <Link to={`/profile/${r.reporter?.username}`} className="hover:text-isle-green transition-colors">{r.reporter?.username ?? "?"}</Link>
                            <span className="text-isle-text3"> → </span>
                            <Link to={`/profile/${r.reported?.username}`} className="hover:text-red-400 transition-colors">{r.reported?.username ?? "?"}</Link>
                          </p>
                          {r.description && <p className="font-mono text-[0.72rem] text-isle-text3 mt-1">{r.description}</p>}
                        </div>
                        <span className="font-mono text-[0.62rem] text-isle-text3 flex-shrink-0">{timeAgo(r.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-3 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                        <input
                          value={reportNote[r.id] ?? r.admin_note ?? ""}
                          onChange={e => setReportNote(prev => ({ ...prev, [r.id]: e.target.value }))}
                          placeholder="Admin note..."
                          className="flex-1 bg-black/30 border border-white/10 px-3 py-1.5 font-mono text-[0.72rem] text-isle-text1 outline-none focus:border-white/20"
                          style={{ clipPath: "polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%)" }}
                        />
                        {(["pending","reviewed","resolved","dismissed"] as const).map(s => (
                          <button key={s} onClick={async () => {
                            setReportSaving(r.id);
                            try {
                              await adminReportsApi.update(r.id, { status: s, admin_note: reportNote[r.id] ?? r.admin_note ?? undefined });
                              setReports(prev => prev.map(x => x.id === r.id ? { ...x, status: s, admin_note: reportNote[r.id] ?? x.admin_note } : x));
                              toast.success("Updated.");
                            } catch { toast.error("Failed."); }
                            setReportSaving(null);
                          }}
                          disabled={reportSaving === r.id || r.status === s}
                          className="px-2 py-1.5 font-mono text-[0.58rem] tracking-[1px] uppercase transition-all disabled:opacity-40"
                          style={{
                            background: r.status === s ? `${STATUS_COLOR[s]}20` : "rgba(255,255,255,0.04)",
                            border: `1px solid ${r.status === s ? `${STATUS_COLOR[s]}40` : "rgba(255,255,255,0.08)"}`,
                            color: STATUS_COLOR[s],
                          }}>
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Polls ── */}
      {tab === "polls" && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="font-mono text-[0.65rem] tracking-[3px] uppercase text-isle-text3">{polls.length} poll{polls.length !== 1 ? "s" : ""}</p>
            <button onClick={() => setPollModal(true)}
              className="flex items-center gap-2 px-4 py-2 font-mono text-[0.65rem] tracking-[2px] uppercase text-black transition-all hover:brightness-110"
              style={{ background: "#5aaa30", clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }}>
              <Plus size={11} /> New Poll
            </button>
          </div>
          {polls.length === 0 ? (
            <div className="py-16 text-center" style={{ border: "1px dashed rgba(255,255,255,0.07)" }}>
              <BarChart2 size={24} className="mx-auto mb-3 opacity-20 text-isle-text3" />
              <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No polls yet</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {polls.map(p => (
                <div key={p.id} className="px-5 py-4 flex items-start justify-between gap-4"
                  style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.02)", opacity: p.active ? 1 : 0.5 }}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-[0.6rem] tracking-[1.5px] uppercase px-1.5 py-0.5"
                        style={{ background: p.active ? "rgba(90,170,48,0.1)" : "rgba(255,255,255,0.04)", color: p.active ? "#5aaa30" : "#666", border: `1px solid ${p.active ? "rgba(90,170,48,0.25)" : "rgba(255,255,255,0.07)"}` }}>
                        {p.active ? "Active" : "Closed"}
                      </span>
                      {p.ends_at && <span className="font-mono text-[0.6rem] text-isle-text3">{new Date(p.ends_at) < new Date() ? "Ended" : `Ends ${new Date(p.ends_at).toLocaleDateString()}`}</span>}
                    </div>
                    <p className="font-mono text-[0.85rem] text-isle-text1 mb-1">{p.title}</p>
                    <div className="flex flex-wrap gap-1">
                      {p.options.map((o, i) => (
                        <span key={i} className="font-mono text-[0.6rem] px-1.5 py-0.5"
                          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.4)" }}>
                          {o}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={async () => {
                      await pollsApi.toggle(p.id, !p.active).catch(() => {});
                      setPolls(prev => prev.map(x => x.id === p.id ? { ...x, active: !x.active } : x));
                    }}
                      className="px-2 py-1.5 font-mono text-[0.6rem] tracking-[1px] uppercase transition-all hover:brightness-110"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.4)" }}>
                      {p.active ? "Close" : "Reopen"}
                    </button>
                    <button onClick={async () => {
                      await pollsApi.delete(p.id).catch(() => {});
                      setPolls(prev => prev.filter(x => x.id !== p.id));
                      toast.success("Poll deleted.");
                    }}
                      className="p-1.5 text-isle-text3 hover:text-red-400 transition-colors">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {pollModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
              <div className="absolute inset-0 bg-black/75" onClick={() => setPollModal(false)} />
              <div className="relative z-10 w-full max-w-md p-6"
                style={{ clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)", background: "#0d0d0d", border: "1px solid rgba(90,170,48,0.25)" }}>
                <div className="absolute top-0 left-0 right-0 h-[1px]" style={{ background: "linear-gradient(90deg, #5aaa30, transparent)" }} />
                <h3 className="font-heading text-[0.9rem] tracking-[3px] uppercase text-isle-text1 mb-4">New Poll</h3>
                <div className="flex flex-col gap-3">
                  <input value={pollTitle} onChange={e => setPollTitle(e.target.value)} placeholder="Poll question..."
                    className="w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.78rem] text-isle-text1 outline-none focus:border-isle-green/30"
                    style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }} />
                  <input value={pollDesc} onChange={e => setPollDesc(e.target.value)} placeholder="Description (optional)..."
                    className="w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.78rem] text-isle-text1 outline-none focus:border-isle-green/30"
                    style={{ clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }} />
                  <div className="flex flex-col gap-2">
                    {pollOptions.map((o, i) => (
                      <div key={i} className="flex gap-2">
                        <input value={o} onChange={e => setPollOptions(prev => prev.map((x, j) => j === i ? e.target.value : x))}
                          placeholder={`Option ${i + 1}`}
                          className="flex-1 bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.75rem] text-isle-text1 outline-none focus:border-white/20"
                          style={{ clipPath: "polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%)" }} />
                        {pollOptions.length > 2 && (
                          <button onClick={() => setPollOptions(prev => prev.filter((_, j) => j !== i))}
                            className="p-2 text-isle-text3 hover:text-red-400 transition-colors"><X size={12} /></button>
                        )}
                      </div>
                    ))}
                    {pollOptions.length < 6 && (
                      <button onClick={() => setPollOptions(prev => [...prev, ""])}
                        className="flex items-center gap-1 font-mono text-[0.62rem] tracking-[1px] uppercase text-isle-text3 hover:text-isle-text1 transition-colors">
                        <Plus size={10} /> Add option
                      </button>
                    )}
                  </div>
                  <input value={pollEndsAt} onChange={e => setPollEndsAt(e.target.value)} type="datetime-local"
                    className="w-full bg-black/40 border border-white/10 px-3 py-2 font-mono text-[0.72rem] text-isle-text1 outline-none focus:border-white/20"
                    style={{ clipPath: "polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%)" }} />
                  <div className="flex gap-3 mt-1">
                    <button onClick={() => setPollModal(false)}
                      className="flex-1 py-2 font-mono text-[0.65rem] tracking-[2px] uppercase"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.4)" }}>
                      Cancel
                    </button>
                    <button onClick={async () => {
                      const opts = pollOptions.filter(o => o.trim());
                      if (!pollTitle.trim() || opts.length < 2) return;
                      setPollSaving(true);
                      try {
                        const created = await pollsApi.create({ title: pollTitle, description: pollDesc || undefined, options: opts, ends_at: pollEndsAt || undefined });
                        setPolls(prev => [{ ...created, active: true }, ...prev]);
                        setPollModal(false); setPollTitle(""); setPollDesc(""); setPollOptions(["", ""]); setPollEndsAt("");
                        toast.success("Poll created!");
                      } catch { toast.error("Failed."); }
                      setPollSaving(false);
                    }} disabled={pollSaving || !pollTitle.trim() || pollOptions.filter(o => o.trim()).length < 2}
                      className="flex-1 py-2 font-mono text-[0.65rem] tracking-[2px] uppercase text-black disabled:opacity-40 flex items-center justify-center gap-2"
                      style={{ background: "#5aaa30", clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)" }}>
                      {pollSaving ? <Loader2 size={11} className="animate-spin" /> : <Plus size={11} />} Create
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Server Status ── */}
      {tab === "server_status" && (
        <div className="max-w-lg">
          <p className="font-mono text-[0.65rem] tracking-[3px] uppercase text-isle-text3 mb-4">
            Control what players see in the sidebar server status widget.
          </p>
          <div className="flex flex-col gap-4 p-5"
            style={{ border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.02)" }}>
            {srvStatus && (
              <div className="flex items-center gap-2 mb-1 pb-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <div className={`w-2 h-2 rounded-full ${srvStatus.is_online ? "animate-pulse" : ""}`}
                  style={{ background: srvStatus.is_online ? "#5aaa30" : "#555" }} />
                <span className="font-mono text-[0.65rem]" style={{ color: srvStatus.is_online ? "#5aaa30" : "#666" }}>
                  Currently: {srvStatus.is_online ? "Online" : "Offline"} — last updated {timeAgo(srvStatus.updated_at)}
                </span>
              </div>
            )}
            <div className="flex items-center gap-3">
              <span className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 w-28">Status</span>
              <div className="flex gap-2">
                {([true, false] as const).map(v => (
                  <button key={String(v)} onClick={() => setSrvForm(f => ({ ...f, is_online: v }))}
                    className="px-3 py-1.5 font-mono text-[0.62rem] tracking-[1px] uppercase transition-all"
                    style={srvForm.is_online === v
                      ? { background: v ? "rgba(90,170,48,0.2)" : "rgba(255,68,68,0.2)", color: v ? "#5aaa30" : "#ff4444", border: `1px solid ${v ? "rgba(90,170,48,0.4)" : "rgba(255,68,68,0.4)"}`, clipPath: "polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%)" }
                      : { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }
                    }>
                    {v ? "Online" : "Offline"}
                  </button>
                ))}
              </div>
            </div>
            {([
              { key: "player_count", label: "Players", type: "number" as const },
              { key: "max_players",  label: "Max Players", type: "number" as const },
              { key: "map_name",     label: "Map Name", type: "text" as const },
              { key: "note",         label: "Note (shown in sidebar)", type: "text" as const },
            ]).map(({ key, label, type }) => (
              <div key={key} className="flex items-center gap-3">
                <span className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 w-28">{label}</span>
                <input
                  type={type}
                  value={(srvForm as any)[key]}
                  onChange={e => setSrvForm(f => ({ ...f, [key]: type === "number" ? Number(e.target.value) : e.target.value }))}
                  className="flex-1 bg-black/40 border border-white/10 px-3 py-1.5 font-mono text-[0.78rem] text-isle-text1 outline-none focus:border-white/20"
                  style={{ clipPath: "polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%)" }}
                />
              </div>
            ))}
            <button onClick={async () => {
              setSrvSaving(true);
              try {
                await serverStatusApi.update(srvForm);
                setSrvStatus(prev => prev ? { ...prev, ...srvForm } : null);
                toast.success("Server status updated.");
              } catch { toast.error("Failed to update."); }
              setSrvSaving(false);
            }} disabled={srvSaving}
              className="mt-2 px-5 py-2.5 font-mono text-[0.65rem] tracking-[2px] uppercase text-black transition-all hover:brightness-110 disabled:opacity-40 flex items-center gap-2"
              style={{ background: "#5aaa30", clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
              {srvSaving ? <Loader2 size={11} className="animate-spin" /> : <Server size={11} />}
              Save Status
            </button>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
