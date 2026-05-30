import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Zap, Link as LinkIcon, Compass, ChevronRight, ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";

const STORAGE_KEY = "isle_hub_onboarded";

const STEPS = [
  {
    icon: Zap,
    color: "#d4520a",
    title: "Welcome to The Pit",
    subtitle: "The dinosaur community hub",
    body: "The Pit is your central base for the The Pit server. Trade dinosaurs, earn Fossils, chat with the community, and track your stats — all in one place.",
    action: null,
  },
  {
    icon: LinkIcon,
    color: "#00e5ff",
    title: "Link Your Accounts",
    subtitle: "Unlock all features",
    body: "Connect your Steam and Discord accounts to verify your in-game identity, receive Fossil bonuses, and enable server-side commands. Patreon supporters get exclusive perks.",
    action: { label: "Go to Settings", href: "/settings" },
  },
  {
    icon: Compass,
    color: "#ffd700",
    title: "Start Exploring",
    subtitle: "You're ready",
    body: "Browse the marketplace for rare dinosaurs, check the live tracker, join community chat, and claim your daily login bonus. The hunt begins now.",
    action: { label: "Open Marketplace", href: "/marketplace" },
  },
];

export default function OnboardingModal() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const done = localStorage.getItem(STORAGE_KEY);
    if (!done) setVisible(true);
  }, []);

  function dismiss() {
    localStorage.setItem(STORAGE_KEY, "1");
    setVisible(false);
  }

  if (!visible) return null;

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-black/75"
        onClick={dismiss}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md"
        style={{
          clipPath: "polygon(0 0,calc(100% - 24px) 0,100% 24px,100% 100%,24px 100%,0 calc(100% - 24px))",
          background: "#111",
          border: `1px solid ${current.color}30`,
          boxShadow: `0 0 60px ${current.color}15`,
        }}
      >
        <button
          onClick={dismiss}
          className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 transition-colors z-10"
        >
          <X size={16} />
        </button>

        {/* Progress dots */}
        <div className="flex gap-1.5 px-8 pt-8 pb-0">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className="flex-1 h-0.5 transition-all duration-300"
              style={{
                background: i <= step ? current.color : "rgba(255,255,255,0.1)",
                boxShadow: i === step ? `0 0 6px ${current.color}` : "none",
              }}
            />
          ))}
        </div>

        <div className="px-8 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {/* Icon */}
              <div
                className="w-14 h-14 flex items-center justify-center mb-6"
                style={{ background: `${current.color}12`, border: `1px solid ${current.color}30` }}
              >
                <Icon size={24} style={{ color: current.color }} />
              </div>

              <p className="font-mono text-[0.69rem] tracking-[4px] uppercase mb-2" style={{ color: current.color }}>
                Step {step + 1} of {STEPS.length} — {current.subtitle}
              </p>
              <h2
                className="mb-4"
                style={{
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontSize: "2rem",
                  letterSpacing: "3px",
                  color: "#fff",
                }}
              >
                {current.title}
              </h2>
              <p className="font-mono text-[0.85rem] text-isle-text3 leading-relaxed mb-8">
                {current.body}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Actions */}
          <div className="flex items-center gap-3">
            {step > 0 && (
              <button
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center gap-1.5 px-4 py-2.5 font-mono text-[0.78rem] tracking-[1.5px] uppercase border border-white/10 text-isle-text3 hover:border-white/20 transition-colors"
              >
                <ChevronLeft size={12} />
                Back
              </button>
            )}

            {current.action ? (
              <Link
                to={current.action.href}
                onClick={isLast ? dismiss : undefined}
                className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black text-center transition-all hover:brightness-110"
                style={{
                  background: current.color,
                  clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
                }}
              >
                {current.action.label}
              </Link>
            ) : null}

            {!isLast ? (
              <button
                onClick={() => setStep((s) => s + 1)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110"
                style={{
                  background: current.color,
                  clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
                }}
              >
                Continue <ChevronRight size={12} />
              </button>
            ) : (
              <button
                onClick={dismiss}
                className="flex-1 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black transition-all hover:brightness-110"
                style={{
                  background: current.color,
                  clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
                }}
              >
                Start Exploring
              </button>
            )}
          </div>

          <button
            onClick={dismiss}
            className="w-full mt-3 font-mono text-[0.69rem] tracking-[2px] uppercase text-isle-text3 hover:text-isle-text2 transition-colors text-center"
          >
            Skip introduction
          </button>
        </div>
      </motion.div>
    </div>
  );
}
