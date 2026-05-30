import { useState, useEffect } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Gem, ShoppingBag, Archive,
  MapPin, Map, Users, Heart, Shield, LogOut, Menu, Search, Settings, X, Trophy,
  Sword, Palette, Newspaper, ChevronLeft, ChevronRight, BookOpen, Store, Radio, Dices, Egg, Zap, Package, Calendar,
  BarChart3, Wifi, WifiOff,
} from "lucide-react";
import { serverStatusApi, type ServerStatus } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { authApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import { FragmentIcon } from "@/components/svg/DinoSVGs";
import ChatDrawer from "@/components/chat/ChatDrawer";
import NotificationBell from "@/components/notifications/NotificationBell";
import PageTransition from "@/components/ui/PageTransition";

const NAV_GROUPS = [
  {
    label: "Play",
    items: [
      { to: "/dashboard",     icon: LayoutDashboard, label: "Dashboard"    },
      { to: "/marketplace",   icon: ShoppingBag,     label: "Marketplace"  },
      { to: "/storage",       icon: Archive,         label: "Storage"      },
      { to: "/tracker",       icon: Map,             label: "Map"          },
      { to: "/live-tracker",  icon: Radio,           label: "Live Tracker" },
      { to: "/quests",        icon: Sword,           label: "Quests"       },
      { to: "/games",         icon: Dices,           label: "Games"        },
      { to: "/dino-shop",     icon: Egg,             label: "Dino Shop"    },
      { to: "/teleport",      icon: Zap,             label: "Teleport"     },
      { to: "/crates",        icon: Package,         label: "Crates"       },
    ],
  },
  {
    label: "Social",
    items: [
      { to: "/friends",    icon: Users,     label: "Friends"      },
      { to: "/leaderboard",icon: Trophy,    label: "Leaderboard"  },
      { to: "/packs",      icon: Users,     label: "Packs"        },
      { to: "/search",     icon: Search,    label: "Find Players" },
      { to: "/news",        icon: Newspaper, label: "News"         },
      { to: "/events",      icon: Calendar,  label: "Events"       },
      { to: "/polls",       icon: BarChart3, label: "Polls"        },
      { to: "/recruitment", icon: Users,     label: "Recruitment"  },
    ],
  },
  {
    label: "Explore",
    items: [
      { to: "/encyclopedia", icon: BookOpen, label: "Encyclopedia" },
    ],
  },
  {
    label: "Support",
    items: [
      { to: "/shop",          icon: Store,   label: "Fossil Shop"   },
      { to: "/patreon",       icon: Heart,   label: "Patreon"       },
      { to: "/skin-designer", icon: Palette, label: "Skin Designer" },
    ],
  },
];

const TIER_COLOR: Record<string, string> = {
  none: "#555", lone_survivor: "#4ade80", pack_hunter: "#fb923c", alpha: "#f43f5e", one_above_all: "#ffd700",
};
const TIER_LABEL: Record<string, string> = {
  none: "", lone_survivor: "Lone Survivor", pack_hunter: "Pack Hunter", alpha: "Alpha", one_above_all: "One Above All",
};

const HEARTBEAT_INTERVAL = 60_000;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed]   = useState(() => {
    try { return localStorage.getItem("sidebar-collapsed") === "1"; } catch { return false; }
  });
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    try { localStorage.setItem("sidebar-collapsed", collapsed ? "1" : "0"); } catch {}
  }, [collapsed]);

  useEffect(() => {
    if (!user) return;
    authApi.heartbeat().catch(() => {});
    const id = setInterval(() => authApi.heartbeat().catch(() => {}), HEARTBEAT_INTERVAL);
    return () => clearInterval(id);
  }, [user?.id]);

  useEffect(() => {
    serverStatusApi.get().then(setServerStatus).catch(() => {});
    const id = setInterval(() => serverStatusApi.get().then(setServerStatus).catch(() => {}), 60_000);
    return () => clearInterval(id);
  }, []);

  async function handleLogout() {
    try { await authApi.logout(); } catch {}
    clearAuth();
    navigate("/", { replace: true });
  }

  const tierColor = TIER_COLOR[user?.patreon_tier ?? "none"];
  const sideW = collapsed ? "w-[58px]" : "w-60";
  const mainML = collapsed ? "lg:ml-[58px]" : "lg:ml-60";

  return (
    <div className="min-h-screen flex" style={{ background: "var(--surface-1)" }}>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/70 z-20 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full z-30 flex flex-col transition-[width] duration-300 overflow-hidden",
          sideW,
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
        style={{
          background: "linear-gradient(180deg, #0a0d08 0%, #080b06 60%, #070a05 100%)",
          borderRight: "1px solid rgba(90,170,48,0.1)",
          boxShadow: "4px 0 32px rgba(0,0,0,0.6)",
        }}
      >
        {/* Scan-line texture */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.008) 3px, rgba(255,255,255,0.008) 4px)",
          zIndex: 0,
        }} />
        <div className="absolute top-0 left-0 w-32 h-32 pointer-events-none" style={{
          background: "radial-gradient(ellipse at 0% 0%, rgba(90,170,48,0.12) 0%, transparent 70%)",
          zIndex: 0,
        }} />

        <div className="relative flex flex-col h-full" style={{ zIndex: 1 }}>

          {/* Logo */}
          <div className={cn("pt-5 pb-4 flex items-center flex-shrink-0 transition-all duration-300", collapsed ? "px-[13px] justify-center" : "px-5 justify-between")}>
            {collapsed ? (
              <NavLink to="/" title="The Pit">
                <img src="/thepitlogo.png" alt="The Pit"
                  className="w-8 h-8 object-contain rounded-full transition-all duration-300 hover:brightness-110"
                  style={{ border: "1px solid rgba(90,170,48,0.3)" }} />
              </NavLink>
            ) : (
              <NavLink to="/" className="flex items-center gap-3 group">
                <div className="relative flex-shrink-0">
                  <div className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ boxShadow: "0 0 16px rgba(90,170,48,0.5)" }} />
                  <img src="/thepitlogo.png" alt="The Pit"
                    className="w-9 h-9 object-contain rounded-full flex-shrink-0 transition-all duration-300 group-hover:brightness-110"
                    style={{ border: "1px solid rgba(90,170,48,0.3)" }} />
                </div>
                <div>
                  <p className="font-heading text-[1.05rem] tracking-[4px] uppercase leading-none whitespace-nowrap" style={{ color: "#e8e8e8" }}>
                    THE <span style={{ color: "#5aaa30" }}>PIT</span>
                  </p>
                  <p className="font-mono text-[0.52rem] tracking-[3px] uppercase mt-0.5 whitespace-nowrap" style={{ color: "rgba(255,255,255,0.2)" }}>
                    Survival Hub
                  </p>
                </div>
              </NavLink>
            )}
            <button onClick={() => setMobileOpen(false)} className="lg:hidden p-1 transition-colors" style={{ color: "rgba(255,255,255,0.3)" }}>
              <X size={15} />
            </button>
          </div>

          {/* Separator */}
          <div className="mx-3 mb-3 flex-shrink-0" style={{
            height: "1px",
            background: "linear-gradient(90deg, rgba(90,170,48,0.3) 0%, rgba(90,170,48,0.08) 60%, transparent 100%)",
          }} />

          {/* Nav */}
          <nav className="flex-1 px-2 py-2 flex flex-col gap-3 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
            {NAV_GROUPS.map(group => (
              <div key={group.label}>
                {!collapsed && (
                  <p className="px-3 mb-1.5 font-mono text-[0.55rem] tracking-[4px] uppercase whitespace-nowrap"
                    style={{ color: "rgba(255,255,255,0.18)" }}>
                    // {group.label}
                  </p>
                )}
                <div className="flex flex-col gap-0.5">
                  {group.items.map(({ to, icon: Icon, label }) => (
                    <NavLink
                      key={to}
                      to={to}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? label : undefined}
                      className={cn(
                        "group relative flex items-center transition-all duration-150 overflow-hidden",
                        collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5"
                      )}
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <div className="absolute inset-0" style={{
                              background: collapsed
                                ? "rgba(90,170,48,0.12)"
                                : "linear-gradient(90deg, rgba(90,170,48,0.15) 0%, rgba(90,170,48,0.04) 70%, transparent 100%)",
                            }} />
                          )}
                          {!isActive && (
                            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                              style={{ background: "rgba(255,255,255,0.03)" }} />
                          )}
                          {!collapsed && (
                            <div className="absolute left-0 top-1 bottom-1 w-[3px] transition-all duration-200"
                              style={{
                                background: isActive ? "#5aaa30" : "transparent",
                                boxShadow: isActive ? "0 0 8px rgba(90,170,48,0.7)" : "none",
                                borderRadius: "0 2px 2px 0",
                              }} />
                          )}
                          <Icon
                            size={collapsed ? 16 : 14}
                            className="flex-shrink-0 relative z-10 transition-colors duration-150"
                            style={{ color: isActive ? "#5aaa30" : "rgba(255,255,255,0.3)" }}
                          />
                          {!collapsed && (
                            <span
                              className="font-mono text-[0.76rem] tracking-[1.5px] uppercase relative z-10 transition-colors duration-150 whitespace-nowrap"
                              style={{ color: isActive ? "#5aaa30" : "rgba(255,255,255,0.4)" }}
                            >
                              {label}
                            </span>
                          )}
                          {!collapsed && isActive && (
                            <div className="ml-auto relative z-10 w-1 h-1 rounded-full flex-shrink-0"
                              style={{ background: "#5aaa30", boxShadow: "0 0 6px #5aaa30" }} />
                          )}
                          {collapsed && isActive && (
                            <div className="absolute right-0 top-1 bottom-1 w-[3px]"
                              style={{
                                background: "#5aaa30",
                                boxShadow: "0 0 8px rgba(90,170,48,0.7)",
                                borderRadius: "2px 0 0 2px",
                              }} />
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}

            {/* Admin */}
            {(user?.role === "admin" || user?.role === "moderator") && (
              <div>
                {!collapsed && (
                  <p className="px-3 mb-1.5 font-mono text-[0.55rem] tracking-[4px] uppercase whitespace-nowrap"
                    style={{ color: "rgba(212,82,10,0.4)" }}>
                    // Staff
                  </p>
                )}
                <NavLink
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? "Admin Panel" : undefined}
                  className={cn(
                    "group relative flex items-center transition-all duration-150 overflow-hidden",
                    collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5"
                  )}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <div className="absolute inset-0" style={{
                          background: collapsed
                            ? "rgba(212,82,10,0.12)"
                            : "linear-gradient(90deg, rgba(212,82,10,0.15) 0%, rgba(212,82,10,0.04) 70%, transparent 100%)",
                        }} />
                      )}
                      {!isActive && (
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                          style={{ background: "rgba(212,82,10,0.04)" }} />
                      )}
                      {!collapsed && (
                        <div className="absolute left-0 top-1 bottom-1 w-[3px] transition-all duration-200"
                          style={{
                            background: isActive ? "#d4520a" : "transparent",
                            boxShadow: isActive ? "0 0 8px rgba(212,82,10,0.7)" : "none",
                            borderRadius: "0 2px 2px 0",
                          }} />
                      )}
                      <Shield size={collapsed ? 16 : 14} className="flex-shrink-0 relative z-10"
                        style={{ color: isActive ? "#d4520a" : "rgba(212,82,10,0.45)" }} />
                      {!collapsed && (
                        <span className="font-mono text-[0.76rem] tracking-[1.5px] uppercase relative z-10 whitespace-nowrap"
                          style={{ color: isActive ? "#d4520a" : "rgba(212,82,10,0.55)" }}>
                          Admin Panel
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
                <NavLink
                  to="/guide"
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? "Site Guide" : undefined}
                  className={cn(
                    "group relative flex items-center transition-all duration-150 overflow-hidden",
                    collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5"
                  )}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <div className="absolute inset-0" style={{ background: collapsed ? "rgba(212,82,10,0.12)" : "linear-gradient(90deg, rgba(212,82,10,0.15) 0%, rgba(212,82,10,0.04) 70%, transparent 100%)" }} />}
                      {!isActive && <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150" style={{ background: "rgba(212,82,10,0.04)" }} />}
                      {!collapsed && <div className="absolute left-0 top-1 bottom-1 w-[3px] transition-all duration-200" style={{ background: isActive ? "#d4520a" : "transparent", boxShadow: isActive ? "0 0 8px rgba(212,82,10,0.7)" : "none", borderRadius: "0 2px 2px 0" }} />}
                      <BookOpen size={collapsed ? 16 : 14} className="flex-shrink-0 relative z-10" style={{ color: isActive ? "#d4520a" : "rgba(212,82,10,0.45)" }} />
                      {!collapsed && <span className="font-mono text-[0.76rem] tracking-[1.5px] uppercase relative z-10 whitespace-nowrap" style={{ color: isActive ? "#d4520a" : "rgba(212,82,10,0.55)" }}>Site Guide</span>}
                    </>
                  )}
                </NavLink>
              </div>
            )}
          </nav>

          {/* Server status widget */}
          {serverStatus && !collapsed && (
            <div className="flex-shrink-0 mx-2 mb-2 px-3 py-2 overflow-hidden"
              style={{
                background: serverStatus.is_online ? "rgba(90,170,48,0.06)" : "rgba(255,255,255,0.02)",
                border: `1px solid ${serverStatus.is_online ? "rgba(90,170,48,0.18)" : "rgba(255,255,255,0.06)"}`,
                clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
              }}>
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${serverStatus.is_online ? "animate-pulse" : ""}`}
                  style={{
                    background: serverStatus.is_online ? "#5aaa30" : "#555",
                    boxShadow: serverStatus.is_online ? "0 0 4px #5aaa30" : "none",
                  }} />
                <span className="font-mono text-[0.6rem] tracking-[1.5px] uppercase flex-1 truncate"
                  style={{ color: serverStatus.is_online ? "#5aaa30" : "rgba(255,255,255,0.25)" }}>
                  {serverStatus.is_online ? "Server Online" : "Server Offline"}
                </span>
                {serverStatus.is_online && (
                  <span className="font-mono text-[0.58rem]" style={{ color: "rgba(90,170,48,0.6)" }}>
                    {serverStatus.player_count}/{serverStatus.max_players}
                  </span>
                )}
              </div>
              {serverStatus.is_online && serverStatus.map_name && (
                <p className="font-mono text-[0.56rem] text-isle-text3 mt-0.5 truncate">{serverStatus.map_name}</p>
              )}
            </div>
          )}
          {serverStatus && collapsed && (
            <div className="flex-shrink-0 flex justify-center pb-2" title={serverStatus.is_online ? `Online — ${serverStatus.player_count}/${serverStatus.max_players}` : "Offline"}>
              <div className={`w-2 h-2 rounded-full ${serverStatus.is_online ? "animate-pulse" : ""}`}
                style={{
                  background: serverStatus.is_online ? "#5aaa30" : "#555",
                  boxShadow: serverStatus.is_online ? "0 0 4px #5aaa30" : "none",
                }} />
            </div>
          )}

          {/* Collapse toggle */}
          <div className="flex-shrink-0 px-2 pb-2">
            <button
              onClick={() => setCollapsed(v => !v)}
              className={cn(
                "hidden lg:flex w-full items-center py-2 font-mono text-[0.65rem] tracking-[2px] uppercase transition-all duration-150 hover:brightness-110",
                collapsed ? "justify-center px-0" : "gap-2 px-3"
              )}
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.06)",
                color: "rgba(255,255,255,0.25)",
              }}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <ChevronRight size={13} /> : <><ChevronLeft size={13} /><span>Collapse</span></>}
            </button>
          </div>

          {/* Separator */}
          <div className="mx-3 flex-shrink-0" style={{
            height: "1px",
            background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.07) 40%, rgba(255,255,255,0.03) 100%)",
          }} />

          {/* User card */}
          {user && (
            <div className={cn("flex-shrink-0 p-2", collapsed && "flex flex-col items-center gap-2")}>
              {!collapsed && (
                <Link
                  to="/fragments"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 mb-1.5 relative overflow-hidden block transition-brightness hover:brightness-110"
                  style={{
                    background: "linear-gradient(90deg, rgba(90,170,48,0.12) 0%, rgba(90,170,48,0.04) 70%, transparent 100%)",
                    border: "1px solid rgba(90,170,48,0.25)",
                    clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                    boxShadow: "inset 0 0 20px rgba(90,170,48,0.06)",
                  }}>
                  <div className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: "linear-gradient(180deg, #5aaa30 0%, rgba(90,170,48,0.3) 100%)" }} />
                  <div className="flex items-center gap-2 pl-1">
                    <FragmentIcon size={14} color="#5aaa30" />
                    <span className="font-mono font-black" style={{ color: "#7ccc44", fontSize: "1.05rem", textShadow: "0 0 12px rgba(90,170,48,0.7), 0 0 24px rgba(90,170,48,0.3)" }}>
                      {user.fragments.toLocaleString()}
                    </span>
                    <span className="font-mono text-[0.58rem] tracking-[3px] uppercase ml-auto" style={{ color: "rgba(90,170,48,0.5)" }}>
                      Fossils
                    </span>
                  </div>
                </Link>
              )}

              {collapsed ? (
                /* Collapsed: just avatar + logout */
                <>
                  <Link to={`/profile/${user.username}`} title={user.username}>
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt="" className="w-8 h-8 object-cover"
                        style={{ clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)", border: `1px solid ${tierColor}40` }} />
                    ) : (
                      <div className="w-8 h-8 flex items-center justify-center font-heading text-sm"
                        style={{ background: `${tierColor}15`, border: `1px solid ${tierColor}40`, clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)", color: tierColor }}>
                        {user.username[0]}
                      </div>
                    )}
                  </Link>
                  <button onClick={handleLogout} title="Logout"
                    className="p-1.5 transition-colors hover:text-isle-red" style={{ color: "rgba(255,255,255,0.2)" }}>
                    <LogOut size={12} />
                  </button>
                </>
              ) : (
                /* Expanded: full profile card */
                <div style={{
                  background: `linear-gradient(135deg, ${tierColor}08 0%, rgba(255,255,255,0.02) 100%)`,
                  border: `1px solid ${tierColor}22`,
                  clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                }}>
                  {/* Profile row */}
                  <Link to={`/profile/${user.username}`} onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 group/card hover:bg-white/[0.02] transition-colors">
                    <div className="relative flex-shrink-0">
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt="" className="w-9 h-9 object-cover"
                          style={{ clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)", border: `1px solid ${tierColor}50` }} />
                      ) : (
                        <div className="w-9 h-9 flex items-center justify-center font-heading text-sm"
                          style={{ background: `${tierColor}15`, border: `1px solid ${tierColor}40`, clipPath: "polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,0 100%)", color: tierColor }}>
                          {user.username[0]}
                        </div>
                      )}
                      {user.patreon_tier !== "none" && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full"
                          style={{ background: tierColor, boxShadow: `0 0 4px ${tierColor}` }} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[0.83rem] font-bold truncate leading-tight group-hover/card:text-isle-green transition-colors"
                        style={{ color: "#e8e8e8" }}>
                        {user.username}
                      </p>
                      <p className="font-mono text-[0.59rem] tracking-[1.5px] uppercase leading-tight mt-0.5"
                        style={{ color: user.patreon_tier !== "none" ? tierColor : "rgba(255,255,255,0.3)" }}>
                        {user.patreon_tier !== "none" ? TIER_LABEL[user.patreon_tier] : user.role}
                      </p>
                    </div>
                    <MapPin size={10} style={{ color: `${tierColor}50`, flexShrink: 0 }} />
                  </Link>

                  {/* Quick actions row */}
                  <div className="flex items-center" style={{ borderTop: `1px solid ${tierColor}12` }}>
                    {([
                      { to: "/profile/" + user.username, icon: Users,    label: "Profile",    color: tierColor        },
                      { to: "/fragments",                 icon: Gem,      label: "Fossils",    color: "#5aaa30"        },
                      { to: "/settings",                  icon: Settings, label: "Settings",   color: "rgba(255,255,255,0.35)" },
                      { to: "/patreon",                   icon: Heart,    label: "Patreon",    color: "rgba(255,255,255,0.35)" },
                    ] as { to: string; icon: React.ElementType; label: string; color: string }[]).map(({ to, icon: Icon, label, color }) => (
                      <Link key={to} to={to} onClick={() => setMobileOpen(false)} title={label}
                        className="flex-1 flex flex-col items-center gap-0.5 py-2 hover:bg-white/[0.04] transition-colors group/qa">
                        <Icon size={11} style={{ color }} className="transition-transform group-hover/qa:scale-110" />
                        <span className="font-mono text-[0.5rem] tracking-[0.5px] uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>{label}</span>
                      </Link>
                    ))}
                    <button onClick={handleLogout} title="Logout"
                      className="flex-1 flex flex-col items-center gap-0.5 py-2 hover:bg-red-500/5 transition-colors group/logout"
                      style={{ borderLeft: "1px solid rgba(255,255,255,0.05)" }}>
                      <LogOut size={11} className="transition-transform group-hover/logout:scale-110" style={{ color: "rgba(255,68,68,0.5)" }} />
                      <span className="font-mono text-[0.5rem] tracking-[0.5px] uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className={cn("flex-1 flex flex-col min-h-screen relative transition-[margin] duration-300", mainML)}>
        {/* Mobile topbar */}
        <header
          className="lg:hidden flex items-center gap-3 px-4 py-3 border-b sticky top-0 z-10"
          style={{ background: "#080b06", borderColor: "rgba(90,170,48,0.1)" }}
        >
          <button onClick={() => setMobileOpen(true)} style={{ color: "rgba(255,255,255,0.5)" }}>
            <Menu size={20} />
          </button>
          <span className="font-heading text-[1rem] tracking-[4px] uppercase flex-1" style={{ color: "#e8e8e8" }}>
            THE <span style={{ color: "#5aaa30" }}>PIT</span>
          </span>
          <NotificationBell />
        </header>

        {/* Desktop notification bell */}
        <div className="hidden lg:flex absolute top-5 right-6 z-10">
          <NotificationBell />
        </div>

        <main className="flex-1 p-5 sm:p-6 lg:p-8 relative overflow-x-hidden" style={{
          backgroundImage: "url('/banner-dashboard.png')",
          backgroundSize: "cover",
          backgroundPosition: "center 60%",
          backgroundRepeat: "no-repeat",
          backgroundAttachment: "fixed",
        }}>
          <div className="absolute inset-0 pointer-events-none" style={{
            background: "linear-gradient(145deg, rgba(3,5,2,0.97) 0%, rgba(5,8,3,0.96) 40%, rgba(4,7,2,0.93) 70%, rgba(3,5,2,0.87) 100%)",
            zIndex: 0,
          }} />
          <div className="absolute inset-0 pointer-events-none" style={{
            background: "radial-gradient(ellipse 50% 45% at 85% 95%, rgba(212,82,10,0.1) 0%, transparent 60%)",
            zIndex: 0,
          }} />
          <div className="relative pb-20 lg:pb-0" style={{ zIndex: 1 }}>
            <PageTransition>
              {children}
            </PageTransition>
          </div>
        </main>
      </div>

      <ChatDrawer />

      {/* Mobile bottom navigation */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-20 flex items-stretch"
        style={{
          background: "linear-gradient(180deg, #0a0d08 0%, #080b06 100%)",
          borderTop: "1px solid rgba(90,170,48,0.1)",
          boxShadow: "0 -4px 24px rgba(0,0,0,0.6)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        {([
          { to: "/dashboard",   icon: LayoutDashboard, label: "Home"    },
          { to: "/marketplace", icon: ShoppingBag,     label: "Market"  },
          { to: "/news",        icon: Newspaper,       label: "News"    },
          { to: "/friends",     icon: Users,           label: "Friends" },
          { to: "/search",      icon: Search,          label: "Search"  },
        ] as const).map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className="flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 relative overflow-hidden"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <div className="absolute inset-0" style={{ background: "rgba(90,170,48,0.08)" }} />
                )}
                {isActive && (
                  <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: "#5aaa30", boxShadow: "0 0 8px rgba(90,170,48,0.6)" }} />
                )}
                <Icon size={18} className="relative z-10 transition-colors" style={{ color: isActive ? "#5aaa30" : "rgba(255,255,255,0.3)" }} />
                <span className="font-mono text-[0.5rem] tracking-[1px] uppercase relative z-10 transition-colors" style={{ color: isActive ? "#5aaa30" : "rgba(255,255,255,0.3)" }}>
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
