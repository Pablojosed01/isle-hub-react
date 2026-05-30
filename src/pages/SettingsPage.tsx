import { useState, useEffect, useRef } from "react";
import { Save, Link as LinkIcon, Eye, Camera, Loader2, User, ShieldCheck, ChevronRight } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { toast } from "sonner";
import { useLocation, NavLink } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useAuthStore } from "@/stores/authStore";
import { profileApi, authApi } from "@/lib/api";
import { cn } from "@/lib/utils";

type Tab = "profile" | "accounts" | "privacy";

const TABS: { id: Tab; label: string; icon: React.ElementType; to: string; desc: string }[] = [
  { id: "profile",  label: "Profile",          icon: User,       to: "/settings",          desc: "Avatar, name & bio" },
  { id: "accounts", label: "Linked Accounts",  icon: LinkIcon,   to: "/settings/accounts", desc: "Steam, Discord, Patreon" },
  { id: "privacy",  label: "Privacy",          icon: ShieldCheck,to: "/settings/privacy",  desc: "Visibility settings" },
];

const PRIVACY_TOGGLES = [
  { key: "publicProfile", label: "Public Profile",    desc: "Allow anyone to view your profile page." },
  { key: "showSteam",     label: "Show Steam ID",     desc: "Display your Steam profile link on your page." },
  { key: "showSales",     label: "Show Sale History", desc: "Let others see how many dinosaurs you've sold." },
] as const;

type ToggleKey = typeof PRIVACY_TOGGLES[number]["key"];

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

// ── Toggle ────────────────────────────────────────────────────────────────────
function CyberToggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)}
      className="flex-shrink-0 relative transition-all"
      style={{
        width: "44px", height: "22px",
        background: on ? "rgba(90,170,48,0.15)" : "rgba(255,255,255,0.05)",
        border: `1px solid ${on ? "rgba(90,170,48,0.5)" : "rgba(255,255,255,0.1)"}`,
        borderRadius: "2px",
        boxShadow: on ? "0 0 10px rgba(90,170,48,0.2)" : "none",
        cursor: "pointer",
        transition: "all 0.2s",
      }}>
      <div style={{
        position: "absolute",
        top: "3px",
        left: on ? "calc(100% - 19px)" : "3px",
        width: "14px", height: "14px",
        background: on ? "#5aaa30" : "rgba(255,255,255,0.2)",
        boxShadow: on ? "0 0 6px rgba(90,170,48,0.6)" : "none",
        transition: "all 0.2s",
        borderRadius: "1px",
      }} />
    </button>
  );
}

// ── Field ─────────────────────────────────────────────────────────────────────
function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="block font-mono text-[0.58rem] tracking-[3px] uppercase mb-2"
        style={{ color: "rgba(90,170,48,0.6)" }}>
        {label}
      </label>
      {children}
      {hint && (
        <p className="font-mono text-[0.58rem] mt-1.5" style={{ color: "rgba(255,255,255,0.2)" }}>{hint}</p>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "rgba(0,0,0,0.3)",
  border: "1px solid rgba(255,255,255,0.09)",
  padding: "10px 14px",
  fontFamily: "'Share Tech Mono', monospace",
  fontSize: "0.85rem",
  color: "rgba(255,255,255,0.85)",
  outline: "none",
  transition: "border-color 0.15s",
};

// ── Platform card ─────────────────────────────────────────────────────────────
function PlatformCard({
  name, color, icon, connected, meta, action,
}: {
  name: string; color: string; icon: React.ReactNode; connected: boolean;
  meta: string; action: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden flex items-center gap-4 p-5" style={{
      background: connected ? `${color}08` : "rgba(255,255,255,0.01)",
      border: `1px solid ${connected ? `${color}28` : "rgba(255,255,255,0.07)"}`,
      clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
      transition: "border-color 0.2s",
    }}>
      {/* Accent bar */}
      <div className="absolute left-0 top-0 bottom-0 w-[3px]"
        style={{ background: connected ? color : "rgba(255,255,255,0.07)" }} />

      {/* Icon */}
      <div className="flex-shrink-0 w-11 h-11 flex items-center justify-center pl-2" style={{
        background: connected ? `${color}12` : "rgba(255,255,255,0.03)",
        border: `1px solid ${connected ? `${color}30` : "rgba(255,255,255,0.07)"}`,
      }}>
        {icon}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="font-mono text-[0.82rem] font-bold"
            style={{ color: connected ? color : "rgba(255,255,255,0.35)" }}>
            {name}
          </p>
          {connected && (
            <span className="font-mono text-[0.52rem] tracking-[2px] uppercase px-1.5 py-0.5"
              style={{ background: `${color}12`, color, border: `1px solid ${color}35` }}>
              Connected
            </span>
          )}
        </div>
        <p className="font-mono text-[0.65rem] truncate" style={{ color: "rgba(255,255,255,0.25)" }}>
          {meta}
        </p>
      </div>

      {/* Action */}
      <div className="flex-shrink-0">{action}</div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const { user, setAuth, accessToken, updateProfile } = useAuthStore();
  const { pathname } = useLocation();
  const tab: Tab = pathname === "/settings/accounts" ? "accounts" : pathname === "/settings/privacy" ? "privacy" : "profile";
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [uploading, setUploading]         = useState(false);
  const [bio, setBio]                     = useState("");
  const [saving, setSaving]               = useState(false);
  const [username, setUsername]           = useState("");
  const [savingUsername, setSavingUsername] = useState(false);
  const [unlinkingDiscord, setUnlinkingDiscord]         = useState(false);
  const [confirmDiscordUnlink, setConfirmDiscordUnlink] = useState(false);
  const [unlinkingPatreon, setUnlinkingPatreon]         = useState(false);
  const [confirmPatreonUnlink, setConfirmPatreonUnlink] = useState(false);
  const [privacy, setPrivacy] = useState<Record<ToggleKey, boolean>>({
    publicProfile: true, showSteam: true, showSales: true,
  });

  useEffect(() => {
    document.title = "Settings | The Pit";
    profileApi.me().then(p => {
      setBio(p.bio ?? "");
      setUsername(p.username ?? "");
      setPrivacy({
        publicProfile: p.privacy_public ?? true,
        showSteam:     p.privacy_show_steam ?? true,
        showSales:     p.privacy_show_sales ?? true,
      });
    }).catch(() => {});
  }, []);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Image must be under 5 MB."); return; }
    setAvatarPreview(URL.createObjectURL(file));
    if (!accessToken) return;
    setUploading(true);
    try {
      const json = await profileApi.uploadAvatar(file, accessToken);
      updateProfile({ avatar_url: json.avatarUrl });
      setAvatarPreview(null);
      toast.success("Profile picture updated!");
    } catch (err: any) {
      setAvatarPreview(null);
      toast.error(err?.message ?? "Failed to upload image.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function saveUsername() {
    const trimmed = username.trim();
    if (trimmed === (user?.username ?? "")) return;
    setSavingUsername(true);
    try {
      const res = await fetch(`${API_BASE}/profile/username`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ username: trimmed }),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.message ?? "Failed to update username."); return; }
      updateProfile({ username: trimmed });
      toast.success("Username updated.");
    } catch { toast.error("Network error."); }
    finally { setSavingUsername(false); }
  }

  async function saveProfile() {
    setSaving(true);
    try {
      await profileApi.update({ bio });
      toast.success("Profile saved.");
    } catch { toast.error("Failed to save profile."); }
    finally { setSaving(false); }
  }

  async function savePrivacy(key: ToggleKey, value: boolean) {
    const map: Record<ToggleKey, string> = {
      publicProfile: "privacy_public",
      showSteam:     "privacy_show_steam",
      showSales:     "privacy_show_sales",
    };
    try {
      await profileApi.update({ [map[key]]: value });
      setPrivacy(p => ({ ...p, [key]: value }));
      toast.success("Privacy setting updated.");
    } catch { toast.error("Failed to update privacy setting."); }
  }

  async function handleUnlinkPatreon() {
    setUnlinkingPatreon(true);
    try {
      await authApi.unlinkPatreon();
      updateProfile({ patreon_id: null, patreon_tier: "none", patreon_username: null });
      toast.success("Patreon disconnected.");
    } catch { toast.error("Failed to disconnect Patreon."); }
    finally { setUnlinkingPatreon(false); setConfirmPatreonUnlink(false); }
  }

  async function handleUnlinkDiscord() {
    setUnlinkingDiscord(true);
    try {
      await authApi.unlinkDiscord();
      updateProfile({ discord_id: null });
      toast.success("Discord disconnected.");
    } catch { toast.error("Failed to disconnect Discord."); }
    finally { setUnlinkingDiscord(false); setConfirmDiscordUnlink(false); }
  }

  const currentAvatar = avatarPreview ?? user?.avatar_url ?? null;

  return (
    <AppLayout>
      {confirmDiscordUnlink && (
        <ConfirmModal title="Disconnect Discord"
          description="Remove your Discord account link? You can reconnect it at any time from this page."
          confirmLabel="Disconnect" loading={unlinkingDiscord}
          onConfirm={handleUnlinkDiscord} onCancel={() => setConfirmDiscordUnlink(false)} />
      )}
      {confirmPatreonUnlink && (
        <ConfirmModal title="Disconnect Patreon"
          description="Remove your Patreon link? Your tier will be reset to none. You can reconnect at any time."
          confirmLabel="Disconnect" loading={unlinkingPatreon}
          onConfirm={handleUnlinkPatreon} onCancel={() => setConfirmPatreonUnlink(false)} />
      )}

      {/* ── Header ── */}
      <div className="relative mb-8 overflow-hidden px-7 py-6" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(90,170,48,0.07) 0%, rgba(4,7,3,0.95) 55%)",
        border: "1px solid rgba(90,170,48,0.12)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #5aaa30 0%, #7acc44 18%, rgba(90,170,48,0.1) 55%, transparent 100%)",
          boxShadow: "0 0 14px rgba(90,170,48,0.4)",
        }} />
        <div className="absolute top-0 left-0 w-48 h-full pointer-events-none" style={{
          background: "radial-gradient(ellipse at 0% 50%, rgba(90,170,48,0.08) 0%, transparent 70%)",
        }} />
        <p className="font-mono text-[0.6rem] tracking-[5px] uppercase mb-1.5" style={{ color: "rgba(90,170,48,0.65)" }}>
          // Account
        </p>
        <h1 className="font-heading leading-none tracking-[4px] uppercase"
          style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.6rem)", color: "var(--text-1)" }}>
          Settings
        </h1>
      </div>

      <div className="flex gap-6 flex-col lg:flex-row items-start">

        {/* ── Sidebar ── */}
        <nav className="lg:w-52 flex-shrink-0 w-full" style={{
          border: "1px solid rgba(255,255,255,0.06)",
          background: "rgba(3,5,2,0.98)",
        }}>
          {/* Scan-lines */}
          <div className="absolute inset-0 pointer-events-none" style={{
            backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.005) 3px, rgba(255,255,255,0.005) 4px)",
            zIndex: 0,
          }} />
          <div className="relative p-3 flex flex-row lg:flex-col gap-1">
            <p className="hidden lg:block font-mono text-[0.52rem] tracking-[4px] uppercase px-3 pt-2 pb-1"
              style={{ color: "rgba(255,255,255,0.15)" }}>
              // Config
            </p>
            {TABS.map(({ id, label, icon: Icon, to, desc }) => (
              <NavLink key={id} to={to} end={to === "/settings"}
                className="group relative overflow-hidden flex items-center gap-3 px-3 py-3 transition-all duration-150"
                style={({ isActive }) => ({
                  background: isActive ? "rgba(90,170,48,0.1)" : "transparent",
                  borderLeft: `3px solid ${isActive ? "#5aaa30" : "transparent"}`,
                  boxShadow: isActive ? "inset 0 0 20px rgba(90,170,48,0.04)" : "none",
                })}>
                {({ isActive }) => (
                  <>
                    <Icon size={13} className="flex-shrink-0" style={{ color: isActive ? "#5aaa30" : "rgba(255,255,255,0.25)" }} />
                    <div className="flex-1 min-w-0">
                      <p className="font-mono text-[0.7rem] tracking-[1.5px] uppercase leading-none"
                        style={{ color: isActive ? "#5aaa30" : "rgba(255,255,255,0.5)" }}>
                        {label}
                      </p>
                      <p className="hidden lg:block font-mono text-[0.55rem] mt-0.5 truncate"
                        style={{ color: "rgba(255,255,255,0.18)" }}>
                        {desc}
                      </p>
                    </div>
                    {isActive && (
                      <div className="w-1 h-1 rounded-full flex-shrink-0"
                        style={{ background: "#5aaa30", boxShadow: "0 0 6px #5aaa30" }} />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* ── Content ── */}
        <div className="flex-1 min-w-0">

          {/* ──────────────── PROFILE ──────────────── */}
          {tab === "profile" && (
            <div className="flex flex-col gap-4">
              {/* Avatar section */}
              <div className="p-6" style={{
                border: "1px solid rgba(255,255,255,0.07)",
                background: "rgba(3,5,2,0.98)",
                clipPath: "polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%)",
              }}>
                <p className="font-mono text-[0.55rem] tracking-[4px] uppercase mb-5"
                  style={{ color: "rgba(90,170,48,0.5)" }}>
                  // Profile Picture
                </p>
                <div className="flex items-center gap-6">
                  {/* Avatar frame */}
                  <div className="relative flex-shrink-0 cursor-pointer group"
                    onClick={() => !uploading && fileInputRef.current?.click()}>
                    <div style={{
                      width: "88px", height: "88px",
                      clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))",
                      border: "1px solid rgba(90,170,48,0.3)",
                      position: "relative",
                      overflow: "hidden",
                    }}>
                      {currentAvatar ? (
                        <img src={currentAvatar} alt="avatar" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center"
                          style={{ background: "rgba(90,170,48,0.05)" }}>
                          <Camera size={28} style={{ color: "rgba(255,255,255,0.15)" }} />
                        </div>
                      )}
                      {/* Hover / upload overlay */}
                      <div className={cn(
                        "absolute inset-0 flex items-center justify-center transition-opacity",
                        uploading ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      )} style={{ background: "rgba(0,0,0,0.65)" }}>
                        {uploading
                          ? <Loader2 size={22} className="animate-spin" style={{ color: "#5aaa30" }} />
                          : <Camera size={22} style={{ color: "#5aaa30" }} />}
                      </div>
                    </div>
                    {/* Corner accents */}
                    <div className="absolute top-0 left-0 w-3 h-[2px]" style={{ background: "#5aaa30" }} />
                    <div className="absolute top-0 left-0 w-[2px] h-3" style={{ background: "#5aaa30" }} />
                    <div className="absolute bottom-0 right-0 w-3 h-[2px]" style={{ background: "#5aaa30" }} />
                    <div className="absolute bottom-0 right-0 w-[2px] h-3" style={{ background: "#5aaa30" }} />
                  </div>

                  <div className="flex flex-col gap-2">
                    <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden" onChange={handleFileSelect} />
                    <button onClick={() => !uploading && fileInputRef.current?.click()} disabled={uploading}
                      className="font-mono text-[0.68rem] tracking-[2px] uppercase px-4 py-2.5 transition-all flex items-center gap-2"
                      style={{
                        background: "rgba(90,170,48,0.08)",
                        border: "1px solid rgba(90,170,48,0.3)",
                        color: "#5aaa30",
                        cursor: uploading ? "not-allowed" : "pointer",
                        clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                      }}
                      onMouseEnter={e => { if (!uploading) e.currentTarget.style.background = "rgba(90,170,48,0.14)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "rgba(90,170,48,0.08)"; }}>
                      {uploading ? <><Loader2 size={12} className="animate-spin" /> Uploading...</> : <><Camera size={12} /> Change Photo</>}
                    </button>
                    <p className="font-mono text-[0.58rem]" style={{ color: "rgba(255,255,255,0.2)" }}>
                      JPG, PNG, WEBP or GIF · max 5 MB
                    </p>
                  </div>
                </div>
              </div>

              {/* Username + Bio */}
              <div className="p-6 flex flex-col gap-5" style={{
                border: "1px solid rgba(255,255,255,0.07)",
                background: "rgba(3,5,2,0.98)",
                clipPath: "polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%)",
              }}>
                <p className="font-mono text-[0.55rem] tracking-[4px] uppercase"
                  style={{ color: "rgba(90,170,48,0.5)" }}>
                  // Public Profile
                </p>

                {/* Username */}
                <Field label="Username" hint="3–30 characters. Letters, numbers, spaces, - and _">
                  <div className="flex gap-2">
                    <input value={username}
                      onChange={e => setUsername(e.target.value.slice(0, 30))}
                      style={{ ...inputStyle, flex: 1 }}
                      onFocus={e => { e.currentTarget.style.borderColor = "rgba(90,170,48,0.35)"; }}
                      onBlur={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"; }}
                      placeholder="Your display name"
                    />
                    <button onClick={saveUsername}
                      disabled={savingUsername || username.trim() === (user?.username ?? "")}
                      className="flex items-center gap-1.5 px-4 font-mono text-[0.68rem] tracking-[1.5px] uppercase transition-all flex-shrink-0 disabled:opacity-40"
                      style={{
                        background: "rgba(90,170,48,0.08)",
                        border: "1px solid rgba(90,170,48,0.3)",
                        color: "#5aaa30",
                        cursor: "pointer",
                        clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
                      }}>
                      {savingUsername ? <Loader2 size={11} className="animate-spin" /> : <Save size={11} />}
                      Save
                    </button>
                  </div>
                </Field>

                {/* Bio */}
                <Field label={`Bio (${bio.length}/200)`}>
                  <textarea value={bio} onChange={e => setBio(e.target.value.slice(0, 200))} rows={4}
                    placeholder="Tell the community about yourself..."
                    style={{ ...inputStyle, resize: "none" }}
                    onFocus={e => { e.currentTarget.style.borderColor = "rgba(90,170,48,0.35)"; }}
                    onBlur={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"; }}
                  />
                </Field>

                <button onClick={saveProfile} disabled={saving}
                  className="self-start flex items-center gap-2 font-mono text-[0.72rem] tracking-[2.5px] uppercase px-6 py-3 transition-all disabled:opacity-60"
                  style={{
                    background: saving ? "rgba(90,170,48,0.06)" : "rgba(90,170,48,0.12)",
                    border: "1px solid rgba(90,170,48,0.4)",
                    color: "#5aaa30",
                    cursor: saving ? "not-allowed" : "pointer",
                    clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
                    boxShadow: saving ? "none" : "0 0 20px rgba(90,170,48,0.08)",
                  }}
                  onMouseEnter={e => { if (!saving) e.currentTarget.style.background = "rgba(90,170,48,0.18)"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = saving ? "rgba(90,170,48,0.06)" : "rgba(90,170,48,0.12)"; }}>
                  {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}

          {/* ──────────────── ACCOUNTS ──────────────── */}
          {tab === "accounts" && (
            <div className="flex flex-col gap-3">
              <p className="font-mono text-[0.55rem] tracking-[4px] uppercase mb-1"
                style={{ color: "rgba(90,170,48,0.5)" }}>
                // Linked Accounts
              </p>

              {/* Steam */}
              <PlatformCard
                name="Steam" color="#66c0f4" connected={!!user?.steam_id}
                meta={user?.steam_id ? `Steam ID: ${user.steam_id}` : "Primary login method"}
                icon={
                  <svg width="20" height="20" viewBox="0 0 24 24" fill={user?.steam_id ? "#66c0f4" : "#444"}>
                    <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.043-4.525 4.553-4.525 2.511 0 4.554 2.03 4.554 4.525s-2.043 4.524-4.554 4.524h-.106l-4.076 2.911c0 .051.004.101.004.152C11.566 18.963 9.533 21 7.037 21c-2.458 0-4.471-1.977-4.552-4.406L.357 15.368C1.862 21.085 6.37 25.5 12 25.5c6.903 0 12.5-5.597 12.5-12.5S18.903 0 11.979 0z"/>
                  </svg>
                }
                action={
                  <span className="font-mono text-[0.6rem] tracking-[1px] uppercase px-3 py-1.5"
                    style={{ border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.2)" }}>
                    Primary
                  </span>
                }
              />

              {/* Discord */}
              <PlatformCard
                name="Discord" color="#5865f2" connected={!!user?.discord_id}
                meta={user?.discord_id ? `ID: ${user.discord_id}` : "Connect to enable Discord features"}
                icon={
                  <svg width="20" height="20" viewBox="0 0 24 24" fill={user?.discord_id ? "#5865f2" : "#444"}>
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
                  </svg>
                }
                action={
                  user?.discord_id ? (
                    <button disabled={unlinkingDiscord} onClick={() => setConfirmDiscordUnlink(true)}
                      className="font-mono text-[0.6rem] tracking-[1px] uppercase px-3 py-1.5 transition-all disabled:opacity-40"
                      style={{ border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.25)", cursor: "pointer" }}
                      onMouseEnter={e => { e.currentTarget.style.color = "#f43f5e"; e.currentTarget.style.borderColor = "rgba(244,63,94,0.3)"; }}
                      onMouseLeave={e => { e.currentTarget.style.color = "rgba(255,255,255,0.25)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}>
                      {unlinkingDiscord ? "..." : "Disconnect"}
                    </button>
                  ) : (
                    <a href={`${API_BASE}/auth/discord/link`}
                      className="font-mono text-[0.6rem] tracking-[1px] uppercase px-3 py-1.5 transition-all flex items-center gap-1.5"
                      style={{ background: "rgba(88,101,242,0.1)", border: "1px solid rgba(88,101,242,0.3)", color: "#5865f2" }}
                      onMouseEnter={e => { e.currentTarget.style.background = "rgba(88,101,242,0.18)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "rgba(88,101,242,0.1)"; }}>
                      Connect <ChevronRight size={10} />
                    </a>
                  )
                }
              />

              {/* Patreon */}
              <PlatformCard
                name="Patreon" color="#f96854" connected={!!user?.patreon_id}
                meta={user?.patreon_id ? (user.patreon_username ?? `ID ${user.patreon_id}`) : "Link to unlock tier perks"}
                icon={
                  <svg width="20" height="20" viewBox="0 0 24 24" fill={user?.patreon_id ? "#f96854" : "#444"}>
                    <path d="M14.82 2.41c3.96 0 7.18 3.22 7.18 7.21 0 3.96-3.22 7.18-7.18 7.18-3.97 0-7.21-3.22-7.21-7.18 0-3.99 3.24-7.21 7.21-7.21M2 21.6h3.5V2.41H2z"/>
                  </svg>
                }
                action={
                  user?.patreon_id ? (
                    <button disabled={unlinkingPatreon} onClick={() => setConfirmPatreonUnlink(true)}
                      className="font-mono text-[0.6rem] tracking-[1px] uppercase px-3 py-1.5 transition-all disabled:opacity-40"
                      style={{ border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.25)", cursor: "pointer" }}
                      onMouseEnter={e => { e.currentTarget.style.color = "#f43f5e"; e.currentTarget.style.borderColor = "rgba(244,63,94,0.3)"; }}
                      onMouseLeave={e => { e.currentTarget.style.color = "rgba(255,255,255,0.25)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}>
                      {unlinkingPatreon ? "..." : "Disconnect"}
                    </button>
                  ) : (
                    <a href={`${API_BASE}/auth/patreon`}
                      className="font-mono text-[0.6rem] tracking-[1px] uppercase px-3 py-1.5 transition-all flex items-center gap-1.5"
                      style={{ background: "rgba(249,104,84,0.1)", border: "1px solid rgba(249,104,84,0.3)", color: "#f96854" }}
                      onMouseEnter={e => { e.currentTarget.style.background = "rgba(249,104,84,0.18)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "rgba(249,104,84,0.1)"; }}>
                      Connect <ChevronRight size={10} />
                    </a>
                  )
                }
              />

              {/* Tier badge */}
              {user?.patreon_tier && user.patreon_tier !== "none" && (
                <div className="flex items-center gap-3 px-5 py-3" style={{
                  background: "rgba(255,215,0,0.04)",
                  border: "1px solid rgba(255,215,0,0.15)",
                  clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                }}>
                  <div className="w-2 h-2 rounded-full" style={{ background: "#ffd700", boxShadow: "0 0 8px #ffd70060" }} />
                  <p className="font-mono text-[0.65rem] tracking-[2px] uppercase"
                    style={{ color: "#ffd700" }}>
                    {user.patreon_tier.replace(/_/g, " ")} — tier active
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ──────────────── PRIVACY ──────────────── */}
          {tab === "privacy" && (
            <div className="flex flex-col gap-4">
              <div className="p-6 flex flex-col gap-0" style={{
                border: "1px solid rgba(255,255,255,0.07)",
                background: "rgba(3,5,2,0.98)",
                clipPath: "polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%)",
              }}>
                <p className="font-mono text-[0.55rem] tracking-[4px] uppercase mb-5"
                  style={{ color: "rgba(90,170,48,0.5)" }}>
                  // Visibility Settings
                </p>

                <div className="flex flex-col">
                  {PRIVACY_TOGGLES.map(({ key, label, desc }, i) => (
                    <div key={key} className={cn(
                      "flex items-center justify-between gap-4 py-4",
                      i < PRIVACY_TOGGLES.length - 1 ? "border-b border-white/[0.05]" : ""
                    )}>
                      <div>
                        <p className="font-mono text-[0.76rem] font-bold mb-0.5" style={{ color: "rgba(255,255,255,0.75)" }}>
                          {label}
                        </p>
                        <p className="font-mono text-[0.62rem]" style={{ color: "rgba(255,255,255,0.28)" }}>{desc}</p>
                      </div>
                      <CyberToggle on={privacy[key]} onChange={v => savePrivacy(key, v)} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Danger zone */}
              <div className="p-5" style={{
                background: "rgba(244,63,94,0.03)",
                border: "1px solid rgba(244,63,94,0.12)",
                clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
              }}>
                <div className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: "rgba(244,63,94,0.4)" }} />
                <p className="font-mono text-[0.58rem] tracking-[3px] uppercase mb-1" style={{ color: "rgba(244,63,94,0.6)" }}>
                  // Danger Zone
                </p>
                <p className="font-mono text-[0.65rem] mb-4" style={{ color: "rgba(255,255,255,0.25)" }}>
                  Permanently delete your account and all associated data. This cannot be undone.
                </p>
                <button
                  onClick={() => toast.error("Account deletion requires contacting an admin.")}
                  className="font-mono text-[0.68rem] tracking-[2px] uppercase px-4 py-2 transition-all"
                  style={{
                    background: "rgba(244,63,94,0.06)",
                    border: "1px solid rgba(244,63,94,0.25)",
                    color: "#f43f5e",
                    cursor: "pointer",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = "rgba(244,63,94,0.1)"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "rgba(244,63,94,0.06)"; }}>
                  Delete Account
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </AppLayout>
  );
}
