import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useTypewriter } from "@/hooks/useTypewriter";
import { TRexSilhouette, RaptorSilhouette, BrachSilhouette } from "@/components/svg/DinoSVGs";
import { useAuthStore } from "@/stores/authStore";

const PHRASES = ["SURVIVE.", "DOMINATE.", "EVOLVE.", "RULE THE ISLE.", "HUNT OR BE HUNTED.", "BECOME APEX."];

function SteamLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={18} height={18} className="flex-shrink-0">
      <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.029 4.524 4.524s-2.03 4.524-4.524 4.524h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.497 1.009 2.455-.397.957-1.497 1.41-2.455 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z" />
    </svg>
  );
}

function DiscordLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={18} height={18} className="flex-shrink-0">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.1 18.09.118 18.12.143 18.14a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
    </svg>
  );
}


export default function Hero() {
  const text      = useTypewriter(PHRASES);
  const { user }  = useAuthStore();
  const ptclRef   = useRef<HTMLDivElement>(null);
  const fireflyRef = useRef<HTMLDivElement>(null);

  /* Ember / dust particles — fall downward */
  useEffect(() => {
    const container = ptclRef.current;
    if (!container || container.childElementCount > 0) return;
    const colors = ["#d4520a", "#e87a28", "#e87a28", "#e8d0a0", "#8a6a3a"];
    for (let i = 0; i < 42; i++) {
      const el  = document.createElement("div");
      const c   = colors[i % colors.length];
      const sz  = (Math.random() * 2.5 + 0.8).toFixed(1);
      const dur = (Math.random() * 18 + 10).toFixed(1);
      const dly = (Math.random() * 22).toFixed(1);
      const lft = (Math.random() * 100).toFixed(1);
      const drift = (Math.random() * 80 - 40).toFixed(0);
      el.style.cssText = `
        position:absolute; left:${lft}%; top:0;
        width:${sz}px; height:${sz}px; background:${c};
        border-radius:${Math.random() > 0.55 ? "0" : "50%"};
        opacity:${(Math.random() * 0.32 + 0.07).toFixed(2)};
        --drift:${drift}px;
        box-shadow:0 0 ${parseFloat(sz) * 2.5}px ${c};
        animation:particle-fall ${dur}s linear ${dly}s infinite;
        pointer-events:none;
      `;
      container.appendChild(el);
    }
  }, []);

  /* Firefly particles — float upward, jungle green glow */
  useEffect(() => {
    const container = fireflyRef.current;
    if (!container || container.childElementCount > 0) return;
    const colors = ["#5aaa30", "#7acc50", "#4a9a28", "#90d060", "#3d8820"];
    for (let i = 0; i < 32; i++) {
      const el  = document.createElement("div");
      const c   = colors[Math.floor(Math.random() * colors.length)];
      const sz  = (Math.random() * 2.2 + 1).toFixed(1);
      const dur = (Math.random() * 22 + 16).toFixed(1);
      const dly = (Math.random() * 38).toFixed(1);
      const lft = (Math.random() * 100).toFixed(1);
      const drift = (Math.random() * 70 - 35).toFixed(0);
      el.style.cssText = `
        position:absolute; left:${lft}%; bottom:-4px;
        width:${sz}px; height:${sz}px; background:${c};
        border-radius:50%; opacity:0;
        --drift:${drift}px;
        box-shadow:0 0 ${parseFloat(sz) * 5}px ${c}, 0 0 ${parseFloat(sz) * 10}px ${c}55;
        animation:firefly-float ${dur}s ease-in-out ${dly}s infinite;
        pointer-events:none;
      `;
      container.appendChild(el);
    }
  }, []);

  return (
    <section className="relative h-screen min-h-[600px] sm:min-h-[680px] flex flex-col items-center justify-center overflow-hidden">

      {/* Banner image */}
      <img
        src="/banner-dino.png"
        alt="" aria-hidden
        className="absolute inset-0 w-full h-full object-cover object-center z-0 pointer-events-none select-none"
        style={{ opacity: 0.42, filter: "blur(1.5px) saturate(0.65)" }}
      />

      {/* Dark atmospheric overlay — warm green jungle tint */}
      <div
        className="absolute inset-0 z-[1]"
        style={{
          background: `
            linear-gradient(180deg, rgba(5,4,2,0.94) 0%, rgba(6,10,3,0.66) 38%, rgba(7,12,4,0.76) 65%, rgba(5,4,2,0.97) 100%),
            radial-gradient(ellipse 80% 60% at 50% 100%, rgba(12,24,5,0.92) 0%, transparent 80%),
            radial-gradient(ellipse 55% 45% at 50% 38%, rgba(8,15,3,0.20) 0%, transparent 75%),
            radial-gradient(ellipse 42% 40% at 12% 78%, rgba(28,65,8,0.09) 0%, transparent 70%),
            radial-gradient(ellipse 38% 38% at 88% 72%, rgba(22,55,7,0.08) 0%, transparent 70%)
          `,
        }}
      />



      {/* Ember/dust particles */}
      <div ref={ptclRef} className="absolute inset-0 z-[3] overflow-hidden pointer-events-none" />

      {/* Firefly particles */}
      <div ref={fireflyRef} className="absolute inset-0 z-[6] overflow-hidden pointer-events-none" />

      {/* Jungle canopy tree silhouette — multi-layer */}
      <div className="absolute bottom-24 inset-x-0 z-[4] pointer-events-none leading-none">
        <svg
          viewBox="0 0 1440 210"
          preserveAspectRatio="none"
          className="w-full"
          height="210"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Back row — lighter, smaller trees */}
          <path
            fill="rgba(4,10,2,0.65)"
            d="M0,210 L0,118 C18,96 30,62 48,50 C58,43 65,80 80,86 C95,92 100,55 118,44
               C136,33 142,72 162,78 C176,83 184,52 204,42 C224,32 231,70 252,77
               C266,82 274,54 295,45 C316,36 324,73 346,80 C360,85 368,58 390,50
               C412,42 420,78 444,85 C458,89 466,64 490,56 C514,48 522,83 548,90
               L1440,90 L1440,210 Z"
          />
          {/* Mid row — medium trees with irregular canopy */}
          <path
            fill="rgba(3,8,1,0.82)"
            d="M0,210 L0,135 C10,114 20,78 36,66 C44,60 50,96 64,102 C78,108 83,68 100,56
               C117,44 124,86 144,93 C158,98 166,68 186,57 C206,46 214,85 236,93
               C250,97 258,70 280,60 C302,50 310,89 334,97 C348,102 356,75 380,65
               C404,55 413,92 438,100 C452,105 460,80 486,70 C512,60 521,97 548,105
               C562,109 570,85 598,75 C626,65 635,102 665,109 C679,113 687,90 716,82
               C745,74 754,110 785,117 C799,121 807,98 838,90 C869,82 878,118 911,125
               C925,129 933,107 965,99 C997,91 1006,126 1040,133 C1054,137 1062,115 1096,107
               C1130,99 1139,134 1175,141 C1189,145 1197,123 1232,115 C1267,107 1276,142 1313,149
               L1440,149 L1440,210 Z"
          />
          {/* Front row — dark, close foreground trees */}
          <path
            fill="rgba(2,5,1,0.96)"
            d="M0,210 L0,155 C8,136 16,104 30,92 C38,85 44,118 56,123 C68,128 74,92 90,80
               C106,68 112,104 130,111 C142,116 150,88 170,78 C190,68 198,102 220,110
               C232,115 240,90 262,80 C284,70 293,104 318,112 C332,117 340,92 364,82
               C388,72 397,106 424,114 C438,119 446,95 472,85 C498,75 508,109 536,117
               C550,122 558,98 586,88 C614,78 624,112 654,120 C668,125 676,102 706,92
               C736,82 746,116 778,124 C792,129 800,106 832,96 C864,86 874,120 908,128
               C922,133 930,110 964,100 C998,90 1008,124 1044,132 C1058,137 1066,114 1102,104
               C1138,94 1148,128 1186,136 C1200,141 1208,118 1246,108 C1284,98 1294,132 1334,140
               C1348,145 1360,122 1400,112 L1440,105 L1440,210 Z"
          />
          {/* Ground mist band */}
          <path
            fill="rgba(10,24,5,0.55)"
            d="M0,210 L0,188 C200,180 400,172 600,177 C800,182 1000,170 1200,175 C1320,178 1380,182 1440,180 L1440,210 Z"
          />
        </svg>
      </div>

      {/* Dino silhouettes */}
      <div className="absolute bottom-24 inset-x-0 h-28 z-[8] pointer-events-none">
        <div
          className="absolute bottom-1"
          style={{ filter: "drop-shadow(0 0 8px rgba(90,170,48,0.10))", opacity: 0.27, animation: "dino-march 38s linear infinite" }}
        >
          <TRexSilhouette width={145} height={95} />
        </div>
        <div
          className="absolute bottom-3"
          style={{ filter: "drop-shadow(0 0 6px rgba(90,170,48,0.07))", opacity: 0.21, animation: "dino-march 55s linear 18s infinite" }}
        >
          <RaptorSilhouette width={100} height={72} />
        </div>
        <div
          className="absolute bottom-0"
          style={{ filter: "drop-shadow(0 0 10px rgba(90,170,48,0.10))", opacity: 0.18, animation: "dino-march-rev 70s linear 8s infinite" }}
        >
          <BrachSilhouette width={200} height={130} />
        </div>
      </div>

      {/* Jungle fog — dense green-tinted ground mist */}
      <div className="absolute bottom-0 -inset-x-[15%] h-72 z-[7] pointer-events-none">
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 85% 100% at 25% 100%, rgba(18,45,8,0.75) 0%, transparent 70%)", animation: "fog-breathe 7s ease-in-out infinite" }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 85% 100% at 75% 100%, rgba(14,36,6,0.65) 0%, transparent 70%)", animation: "fog-breathe 9s ease-in-out 2.5s infinite" }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 100% 80% at 50% 100%, rgba(8,20,4,0.85) 0%, transparent 80%)", animation: "fog-breathe 11s ease-in-out 5s infinite" }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 60% 60% at 50% 100%, rgba(5,14,3,0.90) 0%, transparent 60%)" }} />
      </div>

      {/* ── Hero content ── */}
      <div className="relative z-10 text-center px-4 sm:px-6 w-full max-w-[960px]">
        <p
          className="font-mono text-[0.72rem] sm:text-[0.85rem] tracking-[3px] sm:tracking-[7px] uppercase text-isle-green mb-4 sm:mb-6"
          style={{ opacity: 0, animation: "rise-fade 0.9s ease 0.4s forwards" }}
        >
          ⎯ WELCOME TO THE JUNGLE ⎯
        </p>

        <h1
          className="font-heading leading-[0.88] tracking-[6px] uppercase mb-3"
          style={{
            fontSize: "clamp(4.5rem, 13vw, 10rem)",
            opacity: 0,
            animation: "rise-fade 0.9s ease 0.6s forwards",
          }}
        >
          <span className="glitch-wrap" data-text="THE PIT">THE PIT</span>
        </h1>

        <div
          className="font-heading tracking-[3px] text-isle-green mb-2"
          style={{
            fontSize: "clamp(1.8rem, 5vw, 4rem)",
            opacity: 0,
            animation: "rise-fade 0.9s ease 0.8s forwards, neon-flicker 8s ease-in-out 4s infinite",
          }}
        >
          THE PREHISTORIC DOMINION
        </div>

        {/* Typewriter */}
        <div
          className="flex items-center justify-center gap-1 mb-6 sm:mb-10"
          style={{ height: "2.8rem", opacity: 0, animation: "rise-fade 0.9s ease 1s forwards" }}
        >
          <span
            className="font-heading tracking-[4px] text-isle-orange"
            style={{ fontSize: "clamp(1.4rem, 3.5vw, 2.6rem)", textShadow: "0 0 12px rgba(184,120,32,0.7)" }}
          >
            {text}
          </span>
          <span
            className="inline-block w-0.5 bg-isle-orange ml-0.5 self-center"
            style={{ height: "1.1em", animation: "pulse-dot 0.65s ease-in-out infinite" }}
          />
        </div>

        {/* CTAs */}
        <div
          className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-center justify-center"
          style={{ opacity: 0, animation: "rise-fade 0.9s ease 1.2s forwards" }}
        >
          {user ? (
            <Link
              to={`/profile/${user.username}`}
              className="inline-flex items-center justify-center gap-2.5 px-8 py-4 sm:py-3.5 text-black font-mono text-[0.85rem] sm:text-[0.9rem] tracking-[3px] uppercase font-bold clip-btn transition-all duration-300 hover:-translate-y-0.5"
              style={{
                background: "linear-gradient(135deg, #d4520a, #e87a28)",
                boxShadow: "0 0 14px rgba(212,82,10,0.55), 0 0 32px rgba(212,82,10,0.2)",
              }}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 0 28px rgba(212,82,10,0.85), 0 0 60px rgba(212,82,10,0.35)")}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = "0 0 14px rgba(212,82,10,0.55), 0 0 32px rgba(212,82,10,0.2)")}
            >
              <span>My Dashboard</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2.5 px-8 py-4 sm:py-3.5 text-black font-mono text-[0.85rem] sm:text-[0.9rem] tracking-[3px] uppercase font-bold clip-btn transition-all duration-300 hover:-translate-y-0.5"
              style={{
                background: "linear-gradient(135deg, #d4520a, #e87a28)",
                boxShadow: "0 0 14px rgba(212,82,10,0.55), 0 0 32px rgba(212,82,10,0.2)",
              }}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 0 28px rgba(212,82,10,0.85), 0 0 60px rgba(212,82,10,0.35)")}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = "0 0 14px rgba(212,82,10,0.55), 0 0 32px rgba(212,82,10,0.2)")}
            >
              <SteamLogo />
              <span>Login with Steam</span>
            </Link>
          )}

          <Link
            to="/tracker"
            className="inline-flex items-center justify-center gap-2.5 px-8 py-4 sm:py-3.5 bg-transparent font-mono text-[0.85rem] sm:text-[0.9rem] tracking-[3px] uppercase clip-btn transition-all duration-300 hover:-translate-y-0.5"
            style={{
              color: "#e8d0a0",
              border: "1px solid rgba(212,92,26,0.35)",
              boxShadow: "0 0 10px rgba(212,92,26,0.1)",
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.borderColor = "rgba(212,92,26,0.7)";
              (e.currentTarget as HTMLElement).style.color = "#e87a28";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.borderColor = "rgba(212,92,26,0.35)";
              (e.currentTarget as HTMLElement).style.color = "#e8d0a0";
            }}
          >
            <span>Live Tracker</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
