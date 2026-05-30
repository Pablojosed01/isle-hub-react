export default function PageLoader() {
  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: "#0a0704" }}>
      <div className="flex flex-col items-center gap-5">
        <img src="/thepitlogo.png" alt="" className="w-14 h-14 object-contain select-none"
          style={{ opacity: 0.5, animation: "fog-breathe 1.4s ease-in-out infinite" }} />
        <div className="w-24 h-[2px] overflow-hidden relative" style={{ background: "rgba(255,255,255,0.05)" }}>
          <div className="absolute inset-0"
            style={{
              background: "linear-gradient(90deg, transparent, #5aaa30 50%, transparent)",
              backgroundSize: "200% 100%",
              animation: "skeleton-shimmer 1.2s linear infinite",
            }} />
        </div>
        <p className="font-mono text-[0.6rem] tracking-[5px] uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>
          Loading...
        </p>
      </div>
    </div>
  );
}
