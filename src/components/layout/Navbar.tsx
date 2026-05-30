import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Menu, X, Zap, ShoppingBag, MapPin,
  Users, Heart, LogIn, LayoutDashboard, ChevronDown,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Features",    to: "/#features",   icon: Zap,         desc: "What the hub offers"      },
  { label: "Marketplace", to: "/marketplace",  icon: ShoppingBag, desc: "Buy and sell dinosaurs"   },
  { label: "Tracker",     to: "/tracker",      icon: MapPin,      desc: "Live server map"          },
  { label: "Community",   to: "/#community",   icon: Users,       desc: "Stats, activity, Discord" },
  { label: "Patreon",     to: "/patreon",      icon: Heart,       desc: "Support & unlock perks"   },
];

export default function Navbar() {
  const [scrolled, setScrolled]     = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen]     = useState(false);
  const megaRef  = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 55);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) setMegaOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500",
          scrolled
            ? "bg-[#050505]/95 backdrop-blur-3xl"
            : "bg-transparent"
        )}
        style={scrolled ? { borderBottom: "1px solid rgba(212,82,10,0.08)", boxShadow: "0 0 40px rgba(0,0,0,0.8)" } : {}}
      >
        <nav className="flex items-center justify-between px-4 sm:px-6 lg:px-10 py-0 max-w-screen-2xl mx-auto h-[64px] sm:h-[84px]">

          {/* ── Logo ── */}
          <Link to="/" className="flex items-center gap-2 sm:gap-4 group flex-shrink-0 z-10">
            <img
              src="/thepitlogo.png"
              alt="The Pit"
              className="w-10 h-10 sm:w-16 sm:h-16 object-contain rounded-full transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_14px_rgba(212,82,10,0.7)]"
              style={{ filter: "drop-shadow(0 0 6px rgba(212,82,10,0.35))" }}
            />
            <div className="flex flex-col leading-none gap-0.5 sm:gap-1">
              <span
                className="font-heading leading-none text-isle-text1"
                style={{ fontSize: "clamp(1.1rem, 3vw, 2.4rem)", letterSpacing: "5px" }}
              >
                THE <span className="text-isle-green">PIT</span>
              </span>
              <span className="hidden sm:block font-mono text-[0.65rem] tracking-[3px] uppercase mt-0.5" style={{ color: "rgba(212,82,10,0.7)" }}>
                The Isle Unofficial Server
              </span>
            </div>
          </Link>

          {/* ── Desktop nav — mega trigger ── */}
          <div ref={megaRef} className="hidden lg:flex items-center h-full relative">

            {/* Nav pill container */}
            <div
              className="flex items-center gap-0.5 px-2 py-1.5"
              style={{
                background: scrolled ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.4)",
                border: "1px solid rgba(255,255,255,0.1)",
                backdropFilter: "blur(12px)",
                clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
              }}
            >
              {NAV_LINKS.map(({ label, to, icon: Icon }) => (
                <Link
                  key={label}
                  to={to}
                  className="relative flex items-center gap-1.5 px-4 py-2 font-mono text-[0.67rem] tracking-[1.5px] uppercase transition-all duration-200 group rounded-sm"
                  style={{ color: "rgba(200,180,140,0.85)" }}
                  onMouseEnter={e => (e.currentTarget.style.color = "#d4520a")}
                  onMouseLeave={e => (e.currentTarget.style.color = "rgba(200,180,140,0.85)")}
                >
                  <Icon size={13} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                  {label}
                </Link>
              ))}

              {/* Explore dropdown trigger */}
              <button
                onClick={() => setMegaOpen(v => !v)}
                className="flex items-center gap-1.5 px-4 py-2 font-mono text-[0.67rem] tracking-[1.5px] uppercase transition-all duration-200 group rounded-sm"
                style={{ color: megaOpen ? "#d4520a" : "rgba(200,180,140,0.85)" }}
              >
                Explore
                <ChevronDown
                  size={13}
                  className="transition-transform duration-200"
                  style={{ transform: megaOpen ? "rotate(180deg)" : "rotate(0deg)" }}
                />
              </button>
            </div>

            {/* ── Mega dropdown ── */}
            <div
              className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-[520px] transition-all duration-300 origin-top"
              style={{
                opacity: megaOpen ? 1 : 0,
                transform: `translateX(-50%) scaleY(${megaOpen ? 1 : 0.92})`,
                pointerEvents: megaOpen ? "auto" : "none",
                background: "rgba(6,6,6,0.97)",
                border: "1px solid rgba(212,82,10,0.12)",
                backdropFilter: "blur(24px)",
                boxShadow: "0 20px 60px rgba(0,0,0,0.8), 0 0 0 1px rgba(212,82,10,0.05)",
                clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,16px 100%,0 calc(100% - 16px))",
              }}
            >
              <div className="px-4 pt-4 pb-2">
                <p className="font-mono text-[0.65rem] tracking-[4px] uppercase text-isle-green opacity-70 mb-3">
                  // Explore The Pit
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Marketplace",  desc: "Trade rare dinosaurs",         to: "/marketplace", icon: ShoppingBag, color: "#d4520a" },
                    { label: "Live Tracker", desc: "See who's on the server",      to: "/tracker",     icon: MapPin,      color: "#5a9ea0" },
                    { label: "Community",    desc: "Find players & friends",        to: "/search",      icon: Users,       color: "#e87a28" },
                    { label: "Patreon",      desc: "Unlock perks & support",       to: "/patreon",     icon: Heart,       color: "#e87a28" },
                    { label: "Fossils",      desc: "Manage your currency",          to: "/fragments",   icon: Zap,         color: "#d4520a" },
                    { label: "Dashboard",    desc: "Your personal hub",             to: "/dashboard",   icon: LayoutDashboard, color: "#aaa" },
                  ].map(({ label, desc, to, icon: Icon, color }) => (
                    <Link
                      key={label}
                      to={to}
                      onClick={() => setMegaOpen(false)}
                      className="flex items-center gap-3 px-3 py-3 rounded-sm transition-all duration-150 group"
                      style={{ border: "1px solid transparent" }}
                      onMouseEnter={e => {
                        (e.currentTarget as HTMLElement).style.background = `${color}08`;
                        (e.currentTarget as HTMLElement).style.borderColor = `${color}25`;
                      }}
                      onMouseLeave={e => {
                        (e.currentTarget as HTMLElement).style.background = "transparent";
                        (e.currentTarget as HTMLElement).style.borderColor = "transparent";
                      }}
                    >
                      <div
                        className="w-8 h-8 flex items-center justify-center flex-shrink-0 transition-all duration-150"
                        style={{ background: `${color}12`, border: `1px solid ${color}25` }}
                      >
                        <Icon size={14} style={{ color }} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[0.78rem] tracking-[1px] uppercase text-isle-text1 group-hover:text-isle-green transition-colors">{label}</p>
                        <p className="font-mono text-[0.65rem] text-isle-text3 truncate">{desc}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
              <div
                className="mx-4 my-3 pt-3 flex items-center justify-between"
                style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
              >
                <span className="font-mono text-[0.65rem] tracking-[2px] text-isle-text3 uppercase">
                  The Isle Unofficial Server
                </span>
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-isle-green" style={{ boxShadow: "0 0 6px #d4520a", animation: "pulse-dot 1.6s ease-in-out infinite" }} />
                  <span className="font-mono text-[0.65rem] text-isle-green uppercase tracking-[2px]">Online</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── Right: status + CTA ── */}
          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Server pill */}
            <div
              className="hidden md:flex items-center gap-2 px-4 py-2.5 font-mono text-[0.68rem] tracking-[2px] uppercase"
              style={{
                background: "rgba(212,82,10,0.08)",
                border: "1px solid rgba(212,82,10,0.25)",
                clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,6px 100%,0 calc(100% - 6px))",
              }}
            >
              <div className="w-2 h-2 rounded-full bg-isle-green" style={{ animation: "pulse-dot 1.6s ease-in-out infinite", boxShadow: "0 0 6px #d4520a" }} />
              <span style={{ color: "rgba(212,82,10,0.85)" }}>Online</span>
            </div>

            {/* Sign In / User CTA */}
            {user ? (
              <Link
                to="/dashboard"
                className="hidden sm:flex items-center gap-2.5 px-3 py-2 transition-all duration-200 hover:-translate-y-0.5 group"
                style={{
                  background: "rgba(212,82,10,0.08)",
                  border: "1px solid rgba(212,82,10,0.25)",
                  clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))",
                }}
              >
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.username}
                    className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                    style={{ border: "1px solid rgba(212,82,10,0.4)" }}
                  />
                ) : (
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 font-mono text-[0.7rem] font-bold text-black"
                    style={{ background: "linear-gradient(135deg, #d4520a, #e87a28)" }}
                  >
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="font-mono text-[0.7rem] tracking-[1.5px] uppercase text-isle-text1 group-hover:text-isle-green transition-colors max-w-[96px] truncate">
                  {user.username}
                </span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:flex items-center gap-3 px-7 py-3 font-mono text-[0.75rem] tracking-[3px] uppercase font-bold text-black transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 group relative overflow-hidden"
                style={{
                  background: "linear-gradient(135deg, #d4520a 0%, #e87a28 100%)",
                  clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
                  boxShadow: "0 0 20px rgba(212,82,10,0.6), 0 0 50px rgba(212,82,10,0.2), 0 4px 12px rgba(0,0,0,0.4)",
                }}
              >
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  style={{
                    background: "linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.35) 50%, transparent 70%)",
                    transform: "translateX(-100%)",
                    animation: "btn-shimmer 0.6s ease forwards",
                  }}
                />
                <LogIn size={16} className="relative z-10" />
                <span className="relative z-10">Sign In</span>
              </Link>
            )}

            {/* Mobile burger */}
            <button
              className="lg:hidden flex items-center justify-center w-10 h-10 transition-all"
              style={{
                background: "rgba(212,82,10,0.07)",
                border: "1px solid rgba(212,82,10,0.2)",
                color: "#d4520a",
                clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
              }}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Menu"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>
      </header>

      {/* ── Mobile full-screen overlay ── */}
      <div
        className={cn(
          "fixed inset-0 z-40 lg:hidden flex flex-col transition-all duration-400",
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        style={{ background: "rgba(4,4,4,0.98)", backdropFilter: "blur(32px)" }}
      >
        {/* Top bar */}
        <div
          className="flex items-center justify-between px-6 py-5"
          style={{ borderBottom: "1px solid rgba(212,82,10,0.08)" }}
        >
          <div className="flex items-center gap-3">
            <img src="/thepitlogo.png" alt="The Pit" className="w-9 h-9 object-contain rounded-full" />
            <span className="font-heading text-xl tracking-[4px] uppercase">
              THE <span className="text-isle-green">PIT</span>
            </span>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-center w-10 h-10 transition-colors"
            style={{ border: "1px solid rgba(212,82,10,0.15)", color: "#d4520a" }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav items */}
        <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-2">
          {NAV_LINKS.map(({ label, to, icon: Icon, desc }, i) => (
            <Link
              key={label}
              to={to}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-4 px-5 py-4 group transition-all duration-200"
              style={{
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.06)",
                clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)",
                transform: mobileOpen ? "translateX(0)" : "translateX(-24px)",
                opacity: mobileOpen ? 1 : 0,
                transition: `transform 0.35s ease ${i * 55}ms, opacity 0.35s ease ${i * 55}ms, border-color 0.2s`,
              }}
            >
              <div
                className="w-10 h-10 flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(212,82,10,0.08)", border: "1px solid rgba(212,82,10,0.15)" }}
              >
                <Icon size={18} className="text-isle-green" />
              </div>
              <div className="flex-1">
                <p className="font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-text1 group-hover:text-isle-green transition-colors">
                  {label}
                </p>
                <p className="font-mono text-[0.71rem] text-isle-text3 mt-0.5">{desc}</p>
              </div>
              <span className="text-isle-text3 group-hover:text-isle-green group-hover:translate-x-1 transition-all font-mono">
                →
              </span>
            </Link>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="px-6 py-6" style={{ borderTop: "1px solid rgba(212,82,10,0.08)" }}>
          <div className="flex items-center gap-2 mb-4 font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-text3">
            <div className="w-1.5 h-1.5 rounded-full bg-isle-green" style={{ animation: "pulse-dot 1.6s ease-in-out infinite", boxShadow: "0 0 6px #d4520a" }} />
            Server Online · The Pit
          </div>

          {user ? (
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-3 w-full py-4 font-mono text-[0.75rem] tracking-[3px] uppercase font-bold text-black transition-all hover:brightness-110"
              style={{
                background: "linear-gradient(135deg, #d4520a, #e87a28)",
                clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)",
                boxShadow: "0 0 24px rgba(212,82,10,0.5)",
              }}
            >
              <LayoutDashboard size={16} />
              Go to Dashboard
            </Link>
          ) : (
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-3 w-full py-4 font-mono text-[0.75rem] tracking-[3px] uppercase font-bold text-black transition-all hover:brightness-110"
              style={{
                background: "linear-gradient(135deg, #d4520a, #e87a28)",
                clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)",
                boxShadow: "0 0 24px rgba(212,82,10,0.5)",
              }}
            >
              <LogIn size={16} />
              Sign In to The Pit
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
