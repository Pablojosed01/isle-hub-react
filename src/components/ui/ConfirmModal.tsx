import { AlertTriangle, X, Loader2 } from "lucide-react";

interface Props {
  title:        string;
  description:  string;
  confirmLabel?: string;
  cancelLabel?:  string;
  loading?:      boolean;
  onConfirm:    () => void;
  onCancel:     () => void;
}

export default function ConfirmModal({
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel  = "Cancel",
  loading      = false,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={() => { if (!loading) onCancel(); }}
      />

      <div
        className="relative z-10 w-full max-w-sm overflow-hidden"
        style={{
          clipPath: "polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,18px 100%,0 calc(100% - 18px))",
          background: "linear-gradient(160deg,#0d0d0d 0%,#111 100%)",
          border: "1px solid rgba(255,68,68,0.25)",
          boxShadow: "0 0 60px rgba(0,0,0,0.8), 0 0 40px rgba(255,68,68,0.06)",
          animation: "rise-fade 0.2s ease",
        }}
      >
        {/* Top accent */}
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg,rgba(255,68,68,0.8),rgba(255,68,68,0.2) 50%,transparent)" }} />

        <button
          onClick={onCancel}
          disabled={loading}
          className="absolute top-4 right-4 text-isle-text3 hover:text-isle-text1 disabled:opacity-40 transition-colors"
        >
          <X size={14} />
        </button>

        <div className="p-7">
          {/* Warning icon */}
          <div className="w-11 h-11 flex items-center justify-center mb-5"
            style={{
              background: "rgba(255,68,68,0.1)",
              border: "1px solid rgba(255,68,68,0.25)",
              clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))",
            }}>
            <AlertTriangle size={20} style={{ color: "rgba(255,68,68,0.8)" }} />
          </div>

          <h3 className="font-heading text-[1.15rem] tracking-[2px] uppercase text-isle-text1 mb-2">
            {title}
          </h3>
          <p className="font-mono text-[0.75rem] text-isle-text3 leading-relaxed mb-7">
            {description}
          </p>

          <div className="flex gap-3">
            <button
              onClick={onCancel}
              disabled={loading}
              className="flex-1 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase border border-white/10 text-isle-text3 hover:border-white/20 hover:text-isle-text1 transition-all disabled:opacity-40"
            >
              {cancelLabel}
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 py-2.5 font-mono text-[0.75rem] tracking-[2px] uppercase font-bold flex items-center justify-center gap-2 transition-all hover:brightness-110 disabled:opacity-60"
              style={{
                background: "linear-gradient(135deg,#cc2222,#e03333)",
                color: "#fff",
                clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))",
                boxShadow: "0 0 16px rgba(255,68,68,0.25)",
              }}
            >
              {loading && <Loader2 size={12} className="animate-spin" />}
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
