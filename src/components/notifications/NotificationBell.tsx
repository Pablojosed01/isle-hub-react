import { useRef, useState, useEffect } from "react";
import { Bell, X, Check, CheckCheck, ShoppingBag, Users, Gem, Shield, Star, Megaphone } from "lucide-react";
import { Link } from "react-router-dom";
import { useNotificationStore, type NotifType } from "@/stores/notificationStore";
import { cn } from "@/lib/utils";

const TYPE_META: Record<NotifType, { icon: React.ElementType; color: string }> = {
  sale:             { icon: ShoppingBag, color: "#d4520a" },
  friend_request:   { icon: Users,       color: "#ffd700" },
  fragment_received:{ icon: Gem,         color: "#00e5ff" },
  system:           { icon: Shield,      color: "#ff6b00" },
  review:           { icon: Star,        color: "#ffd700" },
  announcement:     { icon: Megaphone,   color: "#5aaa30" },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, markRead, markAllRead, dismiss } = useNotificationStore();

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        title="Notifications"
        className="relative flex items-center justify-center transition-all duration-200 group"
        style={{
          width: 36, height: 36,
          background: unreadCount > 0 ? "rgba(212,82,10,0.12)" : "rgba(255,255,255,0.04)",
          border: `1px solid ${unreadCount > 0 ? "rgba(212,82,10,0.35)" : "rgba(255,255,255,0.1)"}`,
          clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
          boxShadow: unreadCount > 0 ? "0 0 14px rgba(212,82,10,0.25)" : "none",
        }}
      >
        <Bell
          size={15}
          style={{ color: unreadCount > 0 ? "#d4520a" : "rgba(255,255,255,0.4)", transition: "color 0.2s" }}
          className="group-hover:scale-110 transition-transform duration-150"
        />
        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center font-mono text-[0.56rem] font-black text-black"
            style={{
              background: "#d4520a",
              boxShadow: "0 0 8px rgba(212,82,10,0.9), 0 0 16px rgba(212,82,10,0.4)",
              clipPath: "polygon(0 0,calc(100% - 3px) 0,100% 3px,100% 100%,0 100%)",
            }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-80 z-50 overflow-hidden"
          style={{
            clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
            background: "#111",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
            <p className="font-mono text-[0.75rem] tracking-[3px] uppercase text-isle-text2">
              Notifications {unreadCount > 0 && <span className="text-isle-green">({unreadCount})</span>}
            </p>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="flex items-center gap-1 font-mono text-[0.65rem] tracking-[1px] uppercase text-isle-text3 hover:text-isle-green transition-colors"
              >
                <CheckCheck size={10} />
                All Read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-8 text-center">
                <p className="font-mono text-[0.75rem] text-isle-text3 tracking-[2px] uppercase">
                  No notifications
                </p>
              </div>
            ) : (
              notifications.map((n) => {
                const { icon: Icon, color } = TYPE_META[n.type];
                const inner = (
                  <div
                    className={cn(
                      "flex gap-3 px-4 py-3 border-b border-white/[0.04] hover:bg-white/[0.03] transition-colors relative group",
                      !n.read && "bg-white/[0.02]"
                    )}
                    onClick={() => markRead(n.id)}
                  >
                    {!n.read && (
                      <div
                        className="absolute left-0 top-0 bottom-0 w-0.5"
                        style={{ background: color }}
                      />
                    )}
                    <div
                      className="flex-shrink-0 w-7 h-7 flex items-center justify-center mt-0.5"
                      style={{ background: `${color}15`, border: `1px solid ${color}30` }}
                    >
                      <Icon size={12} style={{ color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-mono text-[0.78rem] text-isle-text1 mb-0.5 truncate">{n.title}</p>
                      <p className="font-mono text-[0.7rem] text-isle-text3 leading-relaxed line-clamp-2">{n.body}</p>
                      <p className="font-mono text-[0.62rem] text-isle-text3/60 mt-1">{timeAgo(n.createdAt)}</p>
                    </div>
                    <div className="flex-shrink-0 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!n.read && (
                        <button onClick={(e) => { e.stopPropagation(); markRead(n.id); }} className="text-isle-text3 hover:text-isle-green" title="Mark read">
                          <Check size={11} />
                        </button>
                      )}
                      <button onClick={(e) => { e.stopPropagation(); dismiss(n.id); }} className="text-isle-text3 hover:text-isle-red" title="Dismiss">
                        <X size={11} />
                      </button>
                    </div>
                  </div>
                );

                return n.href ? (
                  <Link key={n.id} to={n.href} onClick={() => { markRead(n.id); setOpen(false); }}>
                    {inner}
                  </Link>
                ) : (
                  <div key={n.id}>{inner}</div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
