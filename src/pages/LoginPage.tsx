import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { Gem, ShoppingBag, Users, Shield } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

function SteamLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={22} height={22}>
      <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.029 4.524 4.524s-2.03 4.524-4.524 4.524h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.497 1.009 2.455-.397.957-1.497 1.41-2.455 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z" />
    </svg>
  );
}

const PERKS = [
  { icon: Gem,         label: "Fossil Economy",      desc: "Daily rewards & player transfers" },
  { icon: ShoppingBag, label: "Dino Marketplace",   desc: "Buy, sell and trade species"      },
  { icon: Users,       label: "Friends & Packs",    desc: "Build your crew and coordinate"   },
  { icon: Shield,      label: "Dino Storage",       desc: "Vault your prized dinosaurs"      },
];

const STEAM_ERRORS = ["steam_invalid", "steam_id", "steam_profile", "steam_error"];

export default function LoginPage() {
  const navigate   = useNavigate();
  const [params]   = useSearchParams();
  const { user, isLoading } = useAuthStore();
  const emberRef   = useRef<HTMLDivElement>(null);
  const fireflyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoading && user) navigate("/dashboard", { replace: true });
  }, [user, isLoading]);

  useEffect(() => {
    const c = emberRef.current;
    if (!c || c.childElementCount > 0) return;
    const colors = ["#d4520a", "#e87a28", "#e87a28", "#e8d0a0", "#8a6a3a"];
    for (let i = 0; i < 40; i++) {
      const el = document.createElement("div");
      const col = colors[i % colors.length];
      const sz  = (Math.random() * 2.4 + 0.7).toFixed(1);
      const dur = (Math.random() * 18 + 10).toFixed(1);
      const dly = (Math.random() * 22).toFixed(1);
      const lft = (Math.random() * 100).toFixed(1);
      const drift = (Math.random() * 80 - 40).toFixed(0);
      el.style.cssText = `position:absolute;left:${lft}%;top:0;width:${sz}px;height:${sz}px;background:${col};border-radius:${Math.random()>.5?"0":"50%"};opacity:${(Math.random()*.28+.06).toFixed(2)};--drift:${drift}px;box-shadow:0 0 ${parseFloat(sz)*2.5}px ${col};animation:particle-fall ${dur}s linear ${dly}s infinite;pointer-events:none;`;
      c.appendChild(el);
    }
  }, []);

  useEffect(() => {
    const c = fireflyRef.current;
    if (!c || c.childElementCount > 0) return;
    const colors = ["#5aaa30","#7acc50","#4a9a28","#90d060","#3d8820"];
    for (let i = 0; i < 32; i++) {
      const el = document.createElement("div");
      const col = colors[Math.floor(Math.random() * colors.length)];
      const sz  = (Math.random() * 2 + 1).toFixed(1);
      const dur = (Math.random() * 22 + 16).toFixed(1);
      const dly = (Math.random() * 35).toFixed(1);
      const lft = (Math.random() * 100).toFixed(1);
      const drift = (Math.random() * 70 - 35).toFixed(0);
      el.style.cssText = `position:absolute;left:${lft}%;bottom:-4px;width:${sz}px;height:${sz}px;background:${col};border-radius:50%;opacity:0;--drift:${drift}px;box-shadow:0 0 ${parseFloat(sz)*5}px ${col},0 0 ${parseFloat(sz)*10}px ${col}55;animation:firefly-float ${dur}s ease-in-out ${dly}s infinite;pointer-events:none;`;
      c.appendChild(el);
    }
  }, []);

  const error = params.get("error");

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden" style={{ background: "#050402" }}>

      {/* Static background image */}
      <img src="/banner-dashboard.png" alt=""
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        style={{ opacity: 0.75, filter: "saturate(0.65) brightness(0.75)" }}
      />

      {/* Single light vignette — only edges, center stays open */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: `
          linear-gradient(180deg, rgba(3,2,1,0.55) 0%, transparent 20%, transparent 75%, rgba(3,2,1,0.85) 100%),
          linear-gradient(90deg, rgba(3,2,1,0.6) 0%, transparent 25%, transparent 70%, rgba(3,2,1,0.75) 100%)
        `
      }} />

      {/* Grid texture */}
      <div className="absolute inset-0 pointer-events-none" style={{
        opacity: 0.016,
        backgroundImage: "linear-gradient(rgba(212,82,10,0.8) 1px,transparent 1px),linear-gradient(90deg,rgba(212,82,10,0.8) 1px,transparent 1px)",
        backgroundSize: "72px 72px",
      }} />

      {/* Particles */}
      <div ref={emberRef}   className="absolute inset-0 overflow-hidden pointer-events-none z-[3]" />
      <div ref={fireflyRef} className="absolute inset-0 overflow-hidden pointer-events-none z-[4]" />

      {/* Jungle canopy */}
      <div className="absolute bottom-0 inset-x-0 pointer-events-none z-[5] leading-none">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="w-full" height="120">
          <path fill="rgba(2,5,1,0.96)"
            d="M0,120 L0,85 C12,68 22,46 38,36 C46,30 52,60 66,65 C80,70 86,40 104,30 C122,20 130,52 150,59 C164,64 172,42 192,32 C212,22 222,54 245,61 C259,66 268,44 290,34 C312,24 322,56 346,63 C360,68 368,46 393,37 C418,28 428,60 454,67 C468,71 476,51 503,42 C530,33 540,65 568,72 C582,76 590,56 618,47 C646,38 656,70 686,77 C700,81 708,62 738,53 C768,44 778,76 810,83 C824,88 832,69 864,61 C896,53 906,84 939,91 C953,96 961,77 994,69 C1027,61 1038,92 1072,99 C1086,104 1094,85 1129,77 C1164,69 1175,100 1211,107 C1225,112 1233,93 1270,85 C1307,77 1318,108 1356,115 L1440,118 L1440,120 Z" />
        </svg>
      </div>

      {/* Ground mist */}
      <div className="absolute bottom-0 inset-x-0 h-40 z-[6] pointer-events-none">
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 90% 100% at 30% 100%,rgba(16,40,7,0.65) 0%,transparent 65%)", animation: "fog-breathe 7s ease-in-out infinite" }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 90% 100% at 70% 100%,rgba(12,30,5,0.55) 0%,transparent 65%)", animation: "fog-breathe 9s ease-in-out 3s infinite" }} />
      </div>

      {/* ── Main layout ── */}
      <div className="relative z-10 flex flex-col lg:flex-row min-h-screen">

        {/* LEFT — Branding */}
        <div className="flex-1 flex flex-col justify-center px-10 sm:px-16 lg:px-20 py-16 lg:py-0"
          style={{ background: "linear-gradient(90deg, rgba(3,2,1,0.72) 0%, rgba(3,2,1,0.35) 70%, transparent 100%)" }}>
          <div style={{ animation: "rise-fade 0.8s ease 0.1s both" }}>
            <p className="font-mono text-[0.72rem] tracking-[7px] uppercase mb-4"
              style={{ color: "#5aaa30", textShadow: "0 0 14px rgba(90,170,48,0.6)" }}>
              // The Pit — Unofficial Server Hub
            </p>
            <h1 className="font-heading uppercase leading-[0.85] tracking-[4px] mb-6"
              style={{ fontSize: "clamp(3.5rem, 8vw, 6.5rem)", textShadow: "0 0 60px rgba(212,82,10,0.2)" }}>
              Survive.<br />
              <span style={{ color: "#d4520a", textShadow: "0 0 30px rgba(212,82,10,0.5)" }}>Dominate.</span><br />
              Rule.
            </h1>
            <p className="font-mono text-[0.88rem] leading-relaxed mb-10 max-w-sm"
              style={{ color: "rgba(255,255,255,0.4)" }}>
              The community hub for The Isle. Trade dinosaurs, track the herd, and claim your territory.
            </p>

            {/* Perks */}
            <div className="grid grid-cols-2 gap-2.5 max-w-sm">
              {PERKS.map(({ icon: Icon, label, desc }) => (
                <div key={label} className="flex items-start gap-3 px-3.5 py-3"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <Icon size={14} style={{ color: "#d4520a", marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <p className="font-mono text-[0.65rem] tracking-[1.5px] uppercase text-isle-text1 leading-none mb-0.5">{label}</p>
                    <p className="font-mono text-[0.6rem] leading-snug" style={{ color: "rgba(255,255,255,0.3)" }}>{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT — Login card */}
        <div className="flex items-center justify-center px-8 sm:px-12 lg:px-16 py-16 lg:py-0 lg:w-[420px] xl:w-[460px] flex-shrink-0"
          style={{ background: "linear-gradient(270deg, rgba(3,2,1,0.65) 0%, rgba(3,2,1,0.3) 70%, transparent 100%)" }}>
          <div className="w-full" style={{ animation: "rise-fade 0.8s ease 0.3s both" }}>

            {/* Error */}
            {error && (
              <div className="mb-5 px-4 py-3 font-mono text-[0.82rem] text-isle-orange"
                style={{ border: "1px solid rgba(255,107,0,0.35)", background: "rgba(255,107,0,0.07)", clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}>
                {error === "steam_invalid" && "Steam verification failed. Please try again."}
                {(error === "steam_id" || error === "steam_profile") && "Could not retrieve your Steam profile."}
                {error === "steam_error" && "Steam login error. Please try again."}
                {error === "banned" && "Your account has been banned from The Pit."}
                {!STEAM_ERRORS.includes(error) && error !== "banned" && "Authentication failed. Please try again."}
              </div>
            )}

            {/* Card */}
            <div className="relative flex flex-col gap-6 p-8"
              style={{
                background: "linear-gradient(145deg,rgba(16,10,4,0.97) 0%,rgba(8,6,2,0.99) 100%)",
                border: "1px solid rgba(212,82,10,0.2)",
                clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,20px 100%,0 calc(100% - 20px))",
                boxShadow: "0 0 80px rgba(212,82,10,0.1),0 40px 100px rgba(0,0,0,0.7),inset 0 1px 0 rgba(255,255,255,0.04)",
              }}>

              {/* Top accent */}
              <div className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none"
                style={{ background: "linear-gradient(90deg,#d4520a 0%,#e87a28 35%,rgba(212,82,10,0.08) 70%,transparent 100%)", boxShadow: "0 0 14px rgba(212,82,10,0.55)" }} />

              {/* Watermark */}
              <div className="absolute bottom-0 right-0 overflow-hidden pointer-events-none select-none leading-none">
                <span className="font-heading block" style={{ fontSize: "8rem", color: "rgba(212,82,10,0.025)", letterSpacing: "-3px", transform: "translateX(12px) translateY(16px)" }}>
                  SIGN IN
                </span>
              </div>

              <div className="relative z-10">
                <p className="font-mono text-[0.6rem] tracking-[4px] uppercase mb-1" style={{ color: "rgba(212,82,10,0.55)" }}>
                  // Steam Required
                </p>
                <h2 className="font-heading text-[2rem] tracking-[3px] uppercase mb-5" style={{ color: "var(--text-1)" }}>
                  Sign In
                </h2>

                <a href={`${API_BASE}/auth/steam`}
                  className="flex items-center justify-center gap-3 w-full py-4 font-mono text-[0.92rem] tracking-[2.5px] uppercase font-bold transition-all duration-200 hover:-translate-y-0.5"
                  style={{
                    background: "linear-gradient(135deg,rgba(23,54,88,0.98),rgba(15,38,62,0.98))",
                    border: "1px solid rgba(103,183,220,0.32)",
                    color: "#67b7dc",
                    clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))",
                    boxShadow: "0 0 20px rgba(103,183,220,0.1)",
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = "0 0 32px rgba(103,183,220,0.25),0 6px 24px rgba(0,0,0,0.5)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = "0 0 20px rgba(103,183,220,0.1)"; }}
                >
                  <SteamLogo />
                  <span>Continue with Steam</span>
                </a>

                <p className="mt-6 font-mono text-[0.68rem] leading-relaxed"
                  style={{ color: "rgba(255,255,255,0.25)", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "1.25rem" }}>
                  Steam is required to verify your in-game identity.
                  Discord can be linked from Settings after signing in.
                </p>
              </div>
            </div>

            <div className="text-center mt-5">
              <a href="/"
                className="font-mono text-[0.7rem] tracking-[3px] uppercase transition-colors duration-200 hover:text-isle-green"
                style={{ color: "rgba(255,255,255,0.22)" }}>
                ← Back to Home
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
