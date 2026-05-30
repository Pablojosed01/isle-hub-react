const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

let getToken: (() => string | null) | null = null;
let onUnauthorized: (() => void) | null = null;

export function configureApi(opts: {
  getToken: () => string | null;
  onUnauthorized: () => void;
}): void {
  getToken = opts.getToken;
  onUnauthorized = opts.onUnauthorized;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken?.();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: "include" });

  if (res.status === 401 && onUnauthorized) {
    onUnauthorized();
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error ?? "Request failed");
  }

  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

export const dailyApi = {
  status: () => api.get<{ claimed: boolean; streak: number; cycleDay: number; nextInSecs: number }>("/daily/status"),
  claim:  () => api.post<{ ok: boolean; bonus: number; streak: number; cycleDay: number; balance: number }>("/daily/claim"),
};

export type Rarity = "common" | "rare" | "legendary";

export interface Listing {
  id: string;
  sellerId: string;
  seller: string;
  species: string;
  rarity: Rarity;
  level: number;
  price: number;
  createdAt: string;
  expiresAt: string | null;
  durationHours: number;
  growth: number;
  prime: boolean;
  mutations: number;
  dinoName: string | null;
}

export interface MyListing {
  id: string; species: string; rarity: Rarity;
  level: number; price: number; status: string; createdAt: string;
  expiresAt: string | null; durationHours: number;
  growth: number; prime: boolean; mutations: number; dinoName: string | null;
}

export interface RecentSales {
  count: number;
  last?: number;
  lastAgo?: string;
  avg?: number;
  min?: number;
  max?: number;
  history?: { price: number; date: string }[];
}

export const marketplaceApi = {
  listings:    () => api.get<Listing[]>("/marketplace/listings"),
  mine:        () => api.get<MyListing[]>("/marketplace/listings/mine"),
  recentSales: (species: string, rarity: string) =>
    api.get<RecentSales>(`/marketplace/listings/recent-sales?species=${encodeURIComponent(species)}&rarity=${encodeURIComponent(rarity)}`),
  create:      (body: { species: string; rarity: Rarity; level: number; price: number; duration_hours?: number; growth?: number; prime?: boolean; mutations?: number; dino_name?: string }) =>
    api.post<Listing & { feeCharged: number }>("/marketplace/listings", body),
  cancel:      (id: string) => api.delete<{ ok: boolean }>(`/marketplace/listings/${id}`),
  buy:         (id: string) => api.post<{ ok: boolean; price: number; fee: number; balance: number }>(`/marketplace/listings/${id}/buy`),
};

export const profileApi = {
  search: (params: { q?: string; tier?: string; role?: string }) => {
    const qs = new URLSearchParams();
    if (params.q)    qs.set("q", params.q);
    if (params.tier) qs.set("tier", params.tier);
    if (params.role) qs.set("role", params.role);
    return api.get<{ id: string; username: string; avatar_url: string | null; role: string; patreon_tier: string; total_sales: number }[]>(`/profile/search?${qs}`);
  },
  me: () => api.get<{
    id: string; username: string; avatar_url: string | null;
    role: string; patreon_tier: string; fragments: number; bio: string;
    total_sales: number; active_listings: number; created_at: string;
  }>("/profile/me"),
  get:    (username: string) => api.get<{
    id: string; username: string; avatar_url: string | null;
    role: string; patreon_tier: string; bio: string;
    steam_id: string | null; total_sales: number | null; member_since: string; last_seen: string | null;
  }>(`/profile/${username}`),
  update: (body: { bio?: string; privacy_public?: boolean; privacy_show_steam?: boolean; privacy_show_sales?: boolean }) =>
    api.patch<{ ok: boolean }>("/profile/me", body),
  trades: (username: string) =>
    api.get<{ sales: { species: string; rarity: string; level: number; price: number; dino_name: string | null; created_at: string }[]; showSales: boolean }>(`/profile/${username}/trades`),
  uploadAvatar: (file: File, accessToken: string) => {
    const form = new FormData();
    form.append("avatar", file);
    return fetch(`${API_BASE}/profile/avatar`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: "include",
      body: form,
    }).then(async r => {
      if (!r.ok) { const b = await r.json().catch(() => ({})); throw new Error(b.detail ?? b.error ?? "Upload failed"); }
      return r.json() as Promise<{ ok: boolean; avatarUrl: string }>;
    });
  },
};

export const authApi = {
  me: () => api.get<{
    id: string;
    username: string;
    avatar_url: string | null;
    role: string;
    patreon_tier: string;
    fragments: number;
    steam_id: string | null;
    discord_id: string | null;
    patreon_id: string | null;
    patreon_username: string | null;
  }>("/auth/me"),

  refresh: () =>
    fetch(`${API_BASE}/auth/refresh`, { method: "POST", credentials: "include" })
      .then(async (r) => {
        if (!r.ok) throw new Error("refresh_failed");
        return r.json() as Promise<{ accessToken: string }>;
      }),

  logout:         () => api.post<{ ok: boolean }>("/auth/logout"),
  unlinkDiscord:  () => api.delete<{ ok: boolean }>("/auth/discord/unlink"),
  unlinkPatreon:  () => api.delete<{ ok: boolean }>("/auth/patreon/unlink"),
  heartbeat:      () => api.post<{ ok: boolean }>("/auth/heartbeat"),
};

export interface Friend {
  id: string; userId: string; username: string;
  avatar: string | null; tier: string; since: string; last_seen: string | null;
}
export interface FriendRequest {
  id: string; userId: string; username: string;
  avatar: string | null; tier: string; direction: "incoming" | "outgoing";
}
export const friendsApi = {
  list:     () => api.get<{ friends: Friend[]; requests: FriendRequest[] }>("/friends"),
  request:  (username: string) => api.post<{ ok: boolean }>("/friends/request", { username }),
  accept:   (id: string) => api.post<{ ok: boolean }>(`/friends/${id}/accept`),
  remove:   (id: string) => api.delete<{ ok: boolean }>(`/friends/${id}`),
  teleport: (id: string) => api.post<{ ok: boolean; cost: number; newBalance: number }>(`/friends/${id}/teleport`),
};

export interface StoredDino {
  id: string; species: string; rarity: string; level: number;
  name: string | null; growth: number; prime: boolean; mutations: number;
  stats: { hunger: number; thirst: number; health: number; stamina: number };
  stored_at: string;
}
export const storageApi = {
  list:   () => api.get<{ dinos: StoredDino[]; maxSlots: number }>("/storage"),
  add:    (body: { species: string; rarity: string; level: number; growth?: number; prime?: boolean; mutations?: number; name?: string; stats?: Record<string, number> }) =>
    api.post<StoredDino>("/storage", body),
  remove: (id: string) => api.delete<{ ok: boolean }>(`/storage/${id}`),
  gift:   (id: string, username: string) => api.post<{ ok: boolean }>(`/storage/${id}/gift`, { username }),
};

export interface AdminUser {
  id: string; username: string; role: string; patreon_tier: string;
  fragments: number; steam_id: string | null; discord_id: string | null;
  created_at: string; banned: boolean;
}
export interface AuditLog {
  id: string; action: string; actor_username: string;
  target_username: string | null; detail: string; created_at: string;
}
export interface AdminListing {
  id: string; species: string; rarity: string; level: number;
  price: number; status: string; createdAt: string; seller: string;
}
export interface AdminTransaction {
  id: string; username: string; delta: number; reason: string; createdAt: string;
}
export interface AdminPack {
  id: string; name: string; tag: string; description: string; created_at: string;
  leader: { id: string; username: string };
  pack_members: [{ count: number }];
}
export const adminApi = {
  users:          (q?: string) => api.get<AdminUser[]>(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  changeRole:     (id: string, role: string) => api.patch<{ ok: boolean }>(`/admin/users/${id}`, { role }),
  setTier:        (id: string, tier: string) => api.patch<{ ok: boolean }>(`/admin/users/${id}/tier`, { tier }),
  toggleBan:      (id: string) => api.post<{ ok: boolean; banned: boolean }>(`/admin/users/${id}/ban`),
  grantFragments: (id: string, amount: number) => api.post<{ ok: boolean; newBalance: number }>(`/admin/users/${id}/fragments`, { amount }),
  removeListing:  (id: string) => api.delete<{ ok: boolean }>(`/admin/listings/${id}`),
  logs:           () => api.get<AuditLog[]>("/admin/logs"),
  listings:       () => api.get<AdminListing[]>("/admin/listings"),
  transactions:   () => api.get<AdminTransaction[]>("/admin/transactions"),
  packs:          () => api.get<AdminPack[]>("/admin/packs"),
  disbandPack:    (id: string) => api.delete<{ ok: boolean }>(`/admin/packs/${id}`),
  announce:       (title: string, body: string, href?: string) => api.post<{ ok: boolean; sent: number }>("/admin/announce", { title, body, href }),
};

export interface Auction {
  id: string;
  sellerId: string;
  seller: string;
  species: string;
  rarity: Rarity;
  level: number;
  startPrice: number;
  buyoutPrice: number | null;
  currentBid: number | null;
  currentBidder: string | null;
  bidCount: number;
  growth: number;
  prime: boolean;
  mutations: number;
  dinoName: string | null;
  status: "active" | "ended" | "cancelled";
  endsAt: string;
  createdAt: string;
}

export const auctionsApi = {
  list:    () => api.get<Auction[]>("/auctions"),
  mine:    () => api.get<Auction[]>("/auctions/mine"),
  bids:    () => api.get<Auction[]>("/auctions/bids"),
  create:  (body: { species: string; rarity: Rarity; level: number; start_price: number; buyout_price?: number; duration_hours?: number; growth?: number; prime?: boolean; mutations?: number; dino_name?: string }) =>
    api.post<Auction & { feeCharged: number }>("/auctions", body),
  bid:     (id: string, amount: number, buyout?: boolean) =>
    api.post<{ ok: boolean; bidAmount: number; isBuyout: boolean; balance: number }>(`/auctions/${id}/bid`, { amount, buyout }),
  cancel:  (id: string) => api.delete<{ ok: boolean }>(`/auctions/${id}`),
};

export const rconApi = {
  ping:    () => api.get<{ ok: boolean; response: string }>("/rcon/ping"),
  command: (cmd: string) => api.post<{ ok: boolean; response: string }>("/rcon/command", { cmd }),
};

export interface Quest {
  id: string; title: string; description: string;
  type: "daily" | "weekly" | "permanent";
  rarity: "common" | "uncommon" | "rare" | "legendary";
  reward_fragments: number;
  objective_type: string; objective_count: number;
  progress: number; claimed: boolean;
}
export const questsApi = {
  list:    () => api.get<Quest[]>("/quests"),
  claim:   (id: string) => api.post<{ ok: boolean; reward: number; newBalance: number }>(`/quests/${id}/claim`),
  checkin: () => api.post<{ ok: boolean }>("/quests/checkin"),
};

export interface SkinPreset {
  id: string; name: string; skin_json: Record<string, any>;
  created_at: string; updated_at: string;
}
export const skinsApi = {
  presets: () => api.get<SkinPreset[]>("/skins/presets"),
  save:    (name: string, skin_json: object) => api.post<SkinPreset>("/skins/presets", { name, skin_json }),
  update:  (id: string, name: string, skin_json: object) => api.patch<{ ok: boolean }>(`/skins/presets/${id}`, { name, skin_json }),
  delete:  (id: string) => api.delete<{ ok: boolean }>(`/skins/presets/${id}`),
  apply:   () => api.post<{ ok: boolean }>("/skins/apply"),
};

export interface NewsArticle {
  id: string; title: string; body: string;
  type: "update" | "event" | "announcement";
  image_url: string | null; created_at: string;
}
export interface NewsArticleAdmin extends NewsArticle { published: boolean; }
export const newsApi = {
  list:       () => api.get<NewsArticle[]>("/news"),
  get:        (id: string) => api.get<NewsArticle>(`/news/${id}`),
  adminList:  () => api.get<NewsArticleAdmin[]>("/news/admin/all"),
  create:     (body: { title: string; body: string; type: string; image_url?: string; published?: boolean }) =>
    api.post<NewsArticle>("/news", body),
  update:     (id: string, body: Partial<{ title: string; body: string; type: string; image_url: string; published: boolean }>) =>
    api.patch<{ ok: boolean }>(`/news/${id}`, body),
  delete:     (id: string) => api.delete<{ ok: boolean }>(`/news/${id}`),
};

export interface FragmentTx {
  id: string; delta: number; reason: string; created_at: string;
}
export const fragmentsApi = {
  ledger:   () => api.get<FragmentTx[]>("/fragments/ledger"),
  transfer: (username: string, amount: number) =>
    api.post<{ ok: boolean; newBalance: number }>("/fragments/transfer", { username, amount }),
};

export const statsApi = {
  get: () => api.get<{ totalMembers: number; totalTrades: number; totalFragments: number }>("/stats"),
};

export interface ServerEvent {
  id: string; title: string; description: string | null;
  type: "season" | "event" | "double_xp" | "tournament" | "maintenance" | "other";
  starts_at: string; ends_at: string | null; image_url: string | null; active: boolean;
}
export const eventsApi = {
  list: () => api.get<ServerEvent[]>("/events"),
};

export interface AdminQuest {
  id: string; title: string; description: string | null;
  type: "daily" | "weekly" | "permanent"; rarity: string;
  reward_fragments: number; objective_type: string; objective_count: number; active: boolean;
}
export const adminQuestsApi = {
  list:   () => api.get<AdminQuest[]>("/admin/quests"),
  create: (body: Omit<AdminQuest, "id">) => api.post<AdminQuest>("/admin/quests", body),
  update: (id: string, body: Partial<Omit<AdminQuest, "id">>) => api.patch<AdminQuest>(`/admin/quests/${id}`, body),
  delete: (id: string) => api.delete<{ ok: boolean }>(`/admin/quests/${id}`),
};

export const adminEventsApi = {
  list:   () => api.get<ServerEvent[]>("/admin/events"),
  create: (body: Omit<ServerEvent, "id">) => api.post<ServerEvent>("/admin/events", body),
  update: (id: string, body: Partial<Omit<ServerEvent, "id">>) => api.patch<ServerEvent>(`/admin/events/${id}`, body),
  delete: (id: string) => api.delete<{ ok: boolean }>(`/admin/events/${id}`),
};

export type ActivityEventType = "sale" | "join" | "pack";
export interface ActivityEvent {
  type: ActivityEventType;
  id: string;
  created_at: string;
  data: Record<string, any>;
}
export const activityApi = {
  feed: () => api.get<ActivityEvent[]>("/activity"),
};

export interface SellerReviewApi {
  id: string; rating: number; comment: string | null; created_at: string;
  reviewer_username: string; reviewer_tier: string;
}
export const reviewsApi = {
  get:    (username: string) => api.get<SellerReviewApi[]>(`/reviews/${username}`),
  submit: (username: string, rating: number, comment: string) =>
    api.post<SellerReviewApi>("/reviews", { username, rating, comment }),
};

export interface ApiNotification {
  id: string; type: string; title: string; body: string;
  href: string | null; read: boolean; created_at: string;
}
export const notificationsApi = {
  list:    () => api.get<ApiNotification[]>("/notifications"),
  read:    (id: string) => api.post<{ ok: boolean }>(`/notifications/${id}/read`),
  readAll: () => api.post<{ ok: boolean }>("/notifications/read-all"),
  dismiss: (id: string) => api.delete<{ ok: boolean }>(`/notifications/${id}`),
};

// ── Server Status ──────────────────────────────────────────────────────────────
export interface ServerStatus {
  is_online: boolean;
  player_count: number;
  max_players: number;
  map_name: string;
  note: string | null;
  updated_at: string;
}
export const serverStatusApi = {
  get:    () => api.get<ServerStatus>("/server-status"),
  update: (body: Partial<Omit<ServerStatus, "updated_at">>) => api.patch<{ ok: boolean }>("/server-status", body),
};

// ── Reports ────────────────────────────────────────────────────────────────────
export const reportsApi = {
  submit: (reported_username: string, reason: string, description?: string) =>
    api.post<{ ok: boolean }>("/reports", { reported_username, reason, description }),
};

export interface AdminReport {
  id: string;
  reason: string;
  description: string | null;
  status: "pending" | "reviewed" | "resolved" | "dismissed";
  admin_note: string | null;
  created_at: string;
  reporter: { username: string } | null;
  reported: { username: string } | null;
}
export const adminReportsApi = {
  list:   () => api.get<AdminReport[]>("/admin/reports"),
  update: (id: string, body: { status?: string; admin_note?: string }) =>
    api.patch<{ ok: boolean }>(`/admin/reports/${id}`, body),
};

// ── Polls ──────────────────────────────────────────────────────────────────────
export interface Poll {
  id: string;
  title: string;
  description: string | null;
  options: string[];
  ends_at: string | null;
  created_at: string;
  total_votes: number;
  option_counts: number[];
  my_vote: number | null;
}
export interface AdminPoll {
  id: string;
  title: string;
  description: string | null;
  options: string[];
  active: boolean;
  ends_at: string | null;
  created_at: string;
}
export const pollsApi = {
  list:   () => api.get<Poll[]>("/polls"),
  vote:   (id: string, option_index: number) => api.post<{ ok: boolean }>(`/polls/${id}/vote`, { option_index }),
  all:    () => api.get<AdminPoll[]>("/polls/all"),
  create: (body: { title: string; description?: string; options: string[]; ends_at?: string }) =>
    api.post<AdminPoll>("/polls", body),
  toggle: (id: string, active: boolean) => api.patch<{ ok: boolean }>(`/polls/${id}`, { active }),
  delete: (id: string) => api.delete<{ ok: boolean }>(`/polls/${id}`),
};

// ── Recruitment ────────────────────────────────────────────────────────────────
export interface RecruitmentPost {
  id: string;
  title: string;
  description: string;
  species_wanted: string[];
  requirements: string | null;
  contact: string | null;
  post_type: "looking_for_pack" | "pack_recruiting";
  created_at: string;
  expires_at: string;
  user_id: string;
  users: { username: string; patreon_tier: string } | null;
}
export const recruitmentApi = {
  list:   () => api.get<RecruitmentPost[]>("/recruitment"),
  create: (body: { title: string; description: string; species_wanted?: string[]; requirements?: string; contact?: string; post_type?: string }) =>
    api.post<RecruitmentPost>("/recruitment", body),
  delete: (id: string) => api.delete<{ ok: boolean }>(`/recruitment/${id}`),
};

export interface ShopItem {
  id: string; name: string; description: string;
  price: number; category: "storage" | "boost";
  value: number; icon: string;
  badge?: string;
}
export interface ShopListing {
  id: string; species: string; rarity: string; level: number;
  price: number; boosted: boolean; boost_expires_at: string | null;
}
export const shopApi = {
  items:      () => api.get<ShopItem[]>("/shop/items"),
  myListings: () => api.get<ShopListing[]>("/shop/my-listings"),
  purchase:   (itemId: string, listingId?: string) =>
    api.post<{ ok: boolean; newBalance: number; newExtraSlots: number }>("/shop/purchase", { itemId, listingId }),
};
