import { Link } from "react-router-dom";
import { MessageSquare, Gamepad2, Heart, Twitter } from "lucide-react";

const COLS = [
  {
    head: "Navigate",
    links: [
      { label: "Home",          to: "/" },
      { label: "Dashboard",     to: "/dashboard" },
      { label: "Marketplace",   to: "/marketplace" },
      { label: "Live Tracker",  to: "/tracker" },
      { label: "Dino Storage",  to: "/storage" },
      { label: "Friends",       to: "/friends" },
    ],
  },
  {
    head: "Community",
    links: [
      { label: "Discord Server", to: "#" },
      { label: "Steam Group",    to: "#" },
      { label: "Patreon",        to: "/patreon" },
      { label: "Leaderboards",   to: "#" },
      { label: "Events",         to: "#" },
      { label: "Pack Registry",  to: "#" },
    ],
  },
  {
    head: "Support",
    links: [
      { label: "How to Connect",  to: "#" },
      { label: "Server Rules",    to: "#" },
      { label: "Report a Player", to: "#" },
      { label: "Contact Admin",   to: "#" },
      { label: "FAQ",             to: "#" },
      { label: "Server Status",   to: "#" },
    ],
  },
];

const SOCIALS = [
  { Icon: MessageSquare, label: "Discord", href: "#", color: "#5865F2" },
  { Icon: Gamepad2,      label: "Steam",   href: "#", color: "#66c0f4" },
  { Icon: Heart,         label: "Patreon", href: "#", color: "#ff424d" },
  { Icon: Twitter,       label: "Twitter", href: "#", color: "#1d9bf0" },
];

export default function Footer() {
  return (
    <footer className="relative" style={{ background: "rgba(4,4,4,1)" }}>
      {/* Top accent line */}
      <div
        className="absolute inset-x-0 top-0 h-px"
        style={{ background: "linear-gradient(90deg, transparent 0%, #d4520a 25%, #e87a28 50%, #d4520a 75%, transparent 100%)" }}
      />

      {/* Background atmosphere */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(ellipse 50% 60% at 15% 0%, rgba(212,82,10,0.03) 0%, transparent 65%),
            radial-gradient(ellipse 40% 50% at 85% 100%, rgba(255,107,0,0.025) 0%, transparent 65%)
          `,
        }}
      />

      <div className="max-w-screen-xl mx-auto px-8 pt-16 pb-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-14">

          {/* Brand */}
          <div>
            <Link to="/" className="flex items-center gap-3 mb-5 group">
              <img
                src="/thepitlogo.png"
                alt="The Pit"
                className="w-10 h-10 object-contain rounded-full flex-shrink-0 transition-all duration-300 group-hover:drop-shadow-[0_0_10px_rgba(212,82,10,0.6)]"
              />
              <div>
                <div className="font-heading text-[1.1rem] tracking-[3px] uppercase text-isle-text1">THE PIT</div>
                <div className="font-mono text-[0.55rem] tracking-[2.5px] uppercase text-isle-text3">The Isle Unofficial Server</div>
              </div>
            </Link>

            <p className="font-mono text-[0.78rem] leading-relaxed text-isle-text3 max-w-[240px] mb-5">
              An unofficial community server for The Isle. Not affiliated with Afterthought LLC or the official development team.
            </p>

            {/* Server status */}
            <div
              className="flex items-center gap-2.5 px-3 py-2 mb-5 w-fit"
              style={{ background: "rgba(212,82,10,0.06)", border: "1px solid rgba(212,82,10,0.15)" }}
            >
              <div
                className="w-1.5 h-1.5 rounded-full bg-isle-green flex-shrink-0"
                style={{ animation: "pulse-dot 1.6s ease-in-out infinite", boxShadow: "0 0 6px #d4520a" }}
              />
              <span className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-green">Server Online</span>
            </div>

            {/* Socials */}
            <div className="flex gap-2">
              {SOCIALS.map(({ Icon, label, href, color }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-8 h-8 flex items-center justify-center text-isle-text3 transition-all duration-250"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.07)",
                    clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,6px 100%,0 calc(100% - 6px))",
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.color = color;
                    (e.currentTarget as HTMLElement).style.borderColor = `${color}40`;
                    (e.currentTarget as HTMLElement).style.background = `${color}12`;
                    (e.currentTarget as HTMLElement).style.boxShadow = `0 0 12px ${color}40`;
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.color = "";
                    (e.currentTarget as HTMLElement).style.borderColor = "";
                    (e.currentTarget as HTMLElement).style.background = "";
                    (e.currentTarget as HTMLElement).style.boxShadow = "";
                  }}
                >
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {COLS.map(({ head, links }) => (
            <div key={head}>
              <p className="font-mono text-[0.7rem] tracking-[4px] uppercase text-isle-green mb-5">{head}</p>
              <ul className="flex flex-col gap-2.5">
                {links.map(({ label, to }) => (
                  <li key={label} className="group flex items-center gap-2">
                    <div
                      className="w-0 h-px bg-isle-green transition-all duration-200 group-hover:w-3 flex-shrink-0"
                      style={{ boxShadow: "0 0 4px #d4520a" }}
                    />
                    <Link
                      to={to}
                      className="font-mono text-[0.78rem] text-isle-text3 hover:text-isle-text1 transition-colors duration-200"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div
          className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}
        >
          <p className="font-mono text-[0.66rem] text-isle-text3 tracking-[1px]">
            © 2025 The Pit · The Isle Unofficial Server · Not affiliated with Afterthought LLC.
          </p>
          <ul className="flex gap-6">
            <li>
              <Link to="/terms" className="font-mono text-[0.66rem] text-isle-text3 hover:text-isle-text2 transition-colors tracking-[1px] uppercase">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="font-mono text-[0.66rem] text-isle-text3 hover:text-isle-text2 transition-colors tracking-[1px] uppercase">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
