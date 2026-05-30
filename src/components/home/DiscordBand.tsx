import { useScrollReveal } from "@/hooks/useScrollReveal";
import { cn } from "@/lib/utils";

function DiscordWordmark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={20} height={20}>
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.1 18.09.118 18.12.143 18.14a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
    </svg>
  );
}

const PERKS = [
  "Strategy channels",
  "Event announcements",
  "Trade listings",
  "Pack recruitment",
  "24/7 mod support",
  "Exclusive giveaways",
];

export default function DiscordBand() {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();

  return (
    <section
      id="discord"
      className="relative py-24 px-8 overflow-hidden"
      style={{ background: "rgba(6,6,6,1)" }}
    >
      {/* Discord purple atmosphere */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(ellipse 70% 60% at 50% 50%, rgba(88,101,242,0.08) 0%, transparent 65%),
            linear-gradient(180deg, rgba(88,101,242,0.04) 0%, transparent 60%)
          `,
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{ background: "linear-gradient(90deg, transparent 0%, rgba(88,101,242,0.35) 30%, rgba(88,101,242,0.35) 70%, transparent 100%)" }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-px pointer-events-none"
        style={{ background: "linear-gradient(90deg, transparent 0%, rgba(88,101,242,0.2) 50%, transparent 100%)" }}
      />

      <div
        ref={ref}
        className={cn("max-w-screen-xl mx-auto reveal-hidden relative z-10", visible && "reveal-visible")}
      >
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">

          {/* Left: headline */}
          <div className="flex-1 text-center lg:text-left">
            <h2
              className="font-heading leading-[0.88] tracking-[2px] uppercase mb-5"
              style={{ fontSize: "clamp(2.8rem, 6vw, 5rem)", color: "#fff" }}
            >
              Join Our<br />
              <span style={{ color: "#7289da" }}>Community</span>
              <br />Discord
            </h2>
            <p className="font-mono text-[0.85rem] text-isle-text3 leading-relaxed max-w-sm mb-8 mx-auto lg:mx-0">
              The hub for The Pit. Strategy, trades, events — all in one place.
            </p>

            <a
              href="https://discord.gg/h6eaGpfszY"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 px-8 py-4 font-mono text-[0.88rem] tracking-[3px] uppercase text-white font-bold clip-btn transition-all duration-300 hover:-translate-y-0.5"
              style={{
                background: "#5865F2",
                boxShadow: "0 0 20px rgba(88,101,242,0.5), 0 0 50px rgba(88,101,242,0.2)",
              }}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 0 35px rgba(88,101,242,0.75), 0 0 70px rgba(88,101,242,0.35)")}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = "0 0 20px rgba(88,101,242,0.5), 0 0 50px rgba(88,101,242,0.2)")}
            >
              <DiscordWordmark />
              <span>Join Our Discord</span>
            </a>
          </div>

          {/* Right: perks grid */}
          <div className="flex-1 w-full max-w-sm">
            <div className="grid grid-cols-2 gap-2">
              {PERKS.map((perk) => (
                <div
                  key={perk}
                  className="flex items-center gap-2.5 px-4 py-3"
                  style={{
                    background: "rgba(88,101,242,0.06)",
                    border: "1px solid rgba(88,101,242,0.14)",
                    clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))",
                  }}
                >
                  <div className="w-1 h-1 rounded-full flex-shrink-0" style={{ background: "#7289da", boxShadow: "0 0 6px #7289da" }} />
                  <span className="font-mono text-[0.72rem] text-isle-text2">{perk}</span>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
