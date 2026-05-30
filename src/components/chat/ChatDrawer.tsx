import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { MessageSquare, X, Send, Trash2, WifiOff, GripHorizontal, ChevronLeft, ChevronRight, MessageCircle, Smile, Hash, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useChat } from "@/hooks/useChat";
import { useAuthStore } from "@/stores/authStore";
import { friendsApi, type Friend } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { ChatRoom } from "@/types/chat";

const ROOMS: { id: ChatRoom; label: string }[] = [
  { id: "general",     label: "general"     },
  { id: "trading",     label: "trading"     },
  { id: "recruitment", label: "recruit"     },
];

const TIER_COLOR: Record<string, string> = {
  none:          "#555",
  lone_survivor: "#4ade80",
  pack_hunter:   "#fb923c",
  alpha:         "#f43f5e",
  one_above_all: "#ffd700",
};

const ROLE_BADGE: Record<string, { label: string; color: string } | null> = {
  admin:     { label: "ADMIN", color: "#d4520a" },
  moderator: { label: "MOD",   color: "#00e5ff" },
  vip:       { label: "VIP",   color: "#ffd700" },
  user:      null,
};

const PANEL_W = 380;
const PANEL_H = 560;

const EMOJI_LIST = [
  "😄","😂","🤣","😅","😎","😤","😭","🤔","😡","👻",
  "🦕","🦖","🐊","🦴","🥩","🌿","🔥","💀","👀","⚡",
  "❤️","👍","🙌","🎉","💪","🏆","💎","🌟","🗡️","🛡️",
];

function renderMentions(text: string, currentUsername: string | undefined) {
  const parts = text.split(/(@\w+)/g);
  return parts.map((part, i) => {
    if (part.startsWith("@")) {
      const mentioned = part.slice(1);
      const isMe = currentUsername && mentioned.toLowerCase() === currentUsername.toLowerCase();
      return (
        <span key={i} className="font-bold px-0.5 rounded-sm"
          style={{ color: isMe ? "#ffd700" : "#00e5ff", background: isMe ? "rgba(255,215,0,0.12)" : "rgba(0,229,255,0.08)" }}>
          {part}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

type Panel = "chat" | "dms";

function getDefaultPos() {
  try {
    const saved = localStorage.getItem("chat-pos");
    if (saved) return JSON.parse(saved);
  } catch {}
  return {
    x: Math.max(0, window.innerWidth  - PANEL_W - 24),
    y: Math.max(0, window.innerHeight - PANEL_H - 80),
  };
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60000)   return "ahora";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ChatDrawer() {
  const [open, setOpen]           = useState(false);
  const [input, setInput]         = useState("");
  const [unread, setUnread]       = useState(0);
  const [pos, setPos]             = useState(getDefaultPos);
  const [panel, setPanel]         = useState<Panel>("chat");
  const [friends, setFriends]     = useState<Friend[]>([]);
  const [friendsLoaded, setFriendsLoaded] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);

  const panelRef     = useRef<HTMLDivElement>(null);
  const posRef       = useRef(pos);
  const bottomRef    = useRef<HTMLDivElement>(null);
  const dmBottomRef  = useRef<HTMLDivElement>(null);
  const inputRef     = useRef<HTMLInputElement>(null);
  const prevCountRef = useRef(0);
  const dragging     = useRef(false);

  const { user } = useAuthStore();
  const {
    messages, onlineCount, connected, activeRoom, setActiveRoom, sendMessage, deleteMessage,
    dmMessages, dmUnread, totalDmUnread, activeDmUserId, activeDmUsername, openDm, closeDm, sendDm,
  } = useChat();

  const roomMessages = messages[activeRoom] ?? [];
  const dmConvo      = activeDmUserId ? (dmMessages[activeDmUserId] ?? []) : [];

  useEffect(() => { posRef.current = pos; }, [pos]);

  useEffect(() => {
    if (panel === "chat") bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [roomMessages.length, panel]);

  useEffect(() => {
    if (panel === "dms" && activeDmUserId) {
      dmBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [dmConvo.length, panel, activeDmUserId]);

  useEffect(() => {
    const count = roomMessages.length;
    if (!open && count > prevCountRef.current) {
      setUnread(u => u + (count - prevCountRef.current));
    }
    prevCountRef.current = count;
  }, [roomMessages.length, open]);

  useEffect(() => {
    if (open) {
      setUnread(0);
      prevCountRef.current = roomMessages.length;
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [open]);

  useEffect(() => {
    if (panel === "dms" && open && !friendsLoaded) {
      friendsApi.list().then(r => { setFriends(r.friends); setFriendsLoaded(true); }).catch(() => {});
    }
  }, [panel, open, friendsLoaded]);

  useEffect(() => {
    function onResize() {
      setPos(p => ({
        x: Math.max(0, Math.min(p.x, window.innerWidth  - PANEL_W - 8)),
        y: Math.max(0, Math.min(p.y, window.innerHeight - 60)),
      }));
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  function onDragStart(e: React.MouseEvent) {
    e.preventDefault();
    dragging.current = true;
    const startMX = e.clientX, startMY = e.clientY;
    const startPX = posRef.current.x, startPY = posRef.current.y;

    function onMove(e: MouseEvent) {
      if (!dragging.current) return;
      const nx = Math.max(0, Math.min(window.innerWidth  - PANEL_W - 8, startPX + e.clientX - startMX));
      const ny = Math.max(0, Math.min(window.innerHeight - 60,           startPY + e.clientY - startMY));
      posRef.current = { x: nx, y: ny };
      if (panelRef.current) {
        panelRef.current.style.left = `${nx}px`;
        panelRef.current.style.top  = `${ny}px`;
      }
    }

    function onUp() {
      dragging.current = false;
      const finalPos = { ...posRef.current };
      setPos(finalPos);
      try { localStorage.setItem("chat-pos", JSON.stringify(finalPos)); } catch {}
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup",   onUp);
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup",   onUp);
  }

  function handleSend() {
    if (!input.trim()) return;
    if (panel === "dms" && activeDmUserId) {
      sendDm(input);
    } else {
      sendMessage(input);
    }
    setInput("");
    setShowEmoji(false);
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  const canDelete   = user?.role === "admin" || user?.role === "moderator";
  const totalUnread = unread + totalDmUnread;
  const showInput   = panel === "chat" || (panel === "dms" && !!activeDmUserId);
  const maxChars    = panel === "dms" ? 2000 : 500;

  return (
    <>
      {/* Floating toggle button */}
      <button
        onClick={() => setOpen(v => !v)}
        className="fixed bottom-4 right-3 sm:bottom-6 sm:right-6 z-[100] flex items-center justify-center w-12 h-12 text-black transition-all duration-200 hover:brightness-110 hover:scale-105 active:scale-95"
        style={{
          background: open ? "#d4520a" : "#5aaa30",
          clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
          boxShadow: open ? "0 0 20px rgba(212,82,10,0.5)" : "0 0 16px rgba(90,170,48,0.45)",
        }}
      >
        {open ? <X size={18} /> : <MessageSquare size={18} />}
        {!open && totalUnread > 0 && (
          <span
            className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-isle-orange text-black font-mono text-[0.62rem] font-bold flex items-center justify-center"
            style={{ boxShadow: "0 0 8px rgba(255,107,0,0.6)" }}
          >
            {totalUnread > 9 ? "9+" : totalUnread}
          </span>
        )}
      </button>

      {/* Draggable chat panel */}
      <div
        ref={panelRef}
        className={cn(
          "fixed z-[99] flex flex-col transition-opacity duration-200",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        style={{
          left:   pos.x,
          top:    pos.y,
          width:  `min(${PANEL_W}px, calc(100vw - 16px))`,
          height: `min(${PANEL_H}px, calc(100svh - 80px))`,
          background: "#090b09",
          border: "1px solid rgba(90,170,48,0.15)",
          clipPath: "polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)",
          boxShadow: "0 8px 64px rgba(0,0,0,0.9), 0 0 24px rgba(90,170,48,0.05)",
        }}
      >
        {/* Top accent bar */}
        <div className="absolute top-0 left-0 right-0 h-[1px] z-10"
          style={{ background: "linear-gradient(90deg, #5aaa30 0%, rgba(90,170,48,0.35) 60%, transparent 100%)" }} />

        {/* ── HEADER ── */}
        <div
          onMouseDown={onDragStart}
          className="flex items-center justify-between px-4 py-2.5 flex-shrink-0 select-none"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", cursor: "grab", background: "rgba(0,0,0,0.25)" }}
        >
          <div className="flex items-center gap-2.5">
            <GripHorizontal size={11} style={{ color: "rgba(255,255,255,0.12)" }} />
            <MessageSquare size={12} className="text-isle-green" />
            <span className="font-heading text-[0.85rem] tracking-[4px] uppercase" style={{ color: "var(--text-1)" }}>
              The Pit
            </span>
            <span className="font-mono text-[0.57rem] tracking-[3px] uppercase text-isle-text3">chat</span>
          </div>
          <div className="flex items-center gap-3">
            {connected ? (
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#5aaa30", boxShadow: "0 0 5px #5aaa30" }} />
                <span className="font-mono text-[0.6rem]" style={{ color: "#5aaa30" }}>{onlineCount}</span>
                <Users size={8} style={{ color: "rgba(90,170,48,0.5)" }} />
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <WifiOff size={9} className="text-isle-text3" />
                <span className="font-mono text-[0.6rem] text-isle-text3">offline</span>
              </div>
            )}
            <button
              onMouseDown={e => e.stopPropagation()}
              onClick={() => setOpen(false)}
              className="w-6 h-6 flex items-center justify-center text-isle-text3 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X size={13} />
            </button>
          </div>
        </div>

        {/* ── PANEL TABS: Chat | DMs ── */}
        <div className="flex flex-shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
          {(["chat", "dms"] as Panel[]).map(tab => {
            const active = panel === tab;
            const color  = tab === "chat" ? "#5aaa30" : "#d4520a";
            return (
              <button
                key={tab}
                onClick={() => { setPanel(tab); if (tab === "chat") closeDm(); }}
                className="flex-1 py-2 flex items-center justify-center gap-1.5 font-mono text-[0.62rem] tracking-[2px] uppercase transition-all duration-150 relative"
                style={{ color: active ? color : "rgba(255,255,255,0.3)" }}
              >
                {active && (
                  <div className="absolute bottom-0 left-0 right-0 h-[2px]" style={{ background: color }} />
                )}
                {tab === "chat" ? <MessageSquare size={9} /> : <MessageCircle size={9} />}
                {tab === "chat" ? "Chat" : "Direct"}
                {tab === "dms" && totalDmUnread > 0 && (
                  <span
                    className="min-w-[14px] h-[14px] px-0.5 flex items-center justify-center font-mono text-[0.5rem] font-black text-black"
                    style={{ background: "#d4520a", clipPath: "polygon(0 0,calc(100% - 2px) 0,100% 2px,100% 100%,0 100%)" }}
                  >
                    {totalDmUnread > 9 ? "9+" : totalDmUnread}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── CHAT: room sub-tabs ── */}
        {panel === "chat" && (
          <div className="flex flex-shrink-0 px-2 py-1.5 gap-1" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
            {ROOMS.map(r => {
              const active = activeRoom === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setActiveRoom(r.id)}
                  className="flex items-center gap-1 px-2.5 py-1 font-mono text-[0.59rem] tracking-[1px] transition-all duration-150"
                  style={active
                    ? { background: "#5aaa30", color: "#000", clipPath: "polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%)" }
                    : { color: "rgba(255,255,255,0.3)" }
                  }
                >
                  <Hash size={8} />
                  {r.label}
                </button>
              );
            })}
          </div>
        )}

        {/* ── DMs: active conversation header ── */}
        {panel === "dms" && activeDmUserId && (
          <div
            className="flex-shrink-0 flex items-center gap-2.5 px-3 py-2.5"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", background: "rgba(0,0,0,0.15)" }}
          >
            <button onClick={closeDm} className="text-isle-text3 hover:text-white transition-colors">
              <ChevronLeft size={14} />
            </button>
            <div className="w-6 h-6 flex items-center justify-center font-heading text-xs flex-shrink-0"
              style={{ background: "rgba(212,82,10,0.18)", border: "1px solid rgba(212,82,10,0.35)", color: "#d4520a" }}>
              {activeDmUsername?.[0]?.toUpperCase()}
            </div>
            <span className="font-mono text-[0.76rem] font-bold text-isle-text1 flex-1">{activeDmUsername}</span>
            <span className="font-mono text-[0.57rem] text-isle-text3 uppercase tracking-[2px]">dm</span>
          </div>
        )}

        {/* ── CHAT: messages ── */}
        {panel === "chat" && (
          <div
            className="flex-1 overflow-y-auto px-3 py-3 flex flex-col"
            style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(90,170,48,0.18) transparent" }}
          >
            {roomMessages.length === 0 && (
              <div className="flex flex-col items-center justify-center flex-1 gap-2 opacity-30">
                <Hash size={18} className="text-isle-text3" />
                <p className="font-mono text-[0.65rem] text-isle-text3 tracking-[3px] uppercase">No messages yet</p>
              </div>
            )}
            {roomMessages.map((msg, idx) => {
              const isOwn      = msg.userId === user?.id;
              const tcolor     = TIER_COLOR[msg.tier] ?? "#666";
              const badge      = ROLE_BADGE[msg.role];
              const prev       = roomMessages[idx - 1];
              const isGrouped  = !!prev && prev.userId === msg.userId;
              const hasMention = !!user?.username && msg.content.toLowerCase().includes(`@${user.username.toLowerCase()}`);

              return (
                <div
                  key={msg.id}
                  className={cn("flex gap-2.5 group relative", isGrouped ? "mt-0.5" : "mt-3.5")}
                  style={hasMention ? {
                    background: "rgba(255,215,0,0.03)",
                    borderLeft: "2px solid rgba(255,215,0,0.35)",
                    paddingLeft: "6px",
                    marginLeft: "-8px",
                  } : undefined}
                >
                  {/* Avatar / spacer */}
                  <div className="w-7 flex-shrink-0">
                    {!isGrouped && (
                      <Link
                        to={`/profile/${msg.username}`}
                        className="w-7 h-7 flex items-center justify-center font-heading text-xs hover:opacity-75 transition-opacity"
                        style={{ background: `${tcolor}14`, border: `1px solid ${tcolor}28`, color: tcolor }}
                      >
                        {msg.username[0].toUpperCase()}
                      </Link>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    {!isGrouped && (
                      <div className="flex items-baseline gap-2 flex-wrap mb-0.5">
                        {msg.packTag && (
                          <span className="font-mono text-[0.55rem] tracking-[1px] font-bold" style={{ color: "#00e5ff" }}>
                            [{msg.packTag}]
                          </span>
                        )}
                        <Link
                          to={`/profile/${msg.username}`}
                          className="font-mono text-[0.74rem] font-bold hover:underline"
                          style={{ color: isOwn ? "#d4520a" : tcolor }}
                        >
                          {msg.username}
                        </Link>
                        {badge && (
                          <span
                            className="font-mono text-[0.5rem] tracking-[1.5px] uppercase px-1 py-0.5"
                            style={{ background: `${badge.color}12`, color: badge.color, border: `1px solid ${badge.color}22` }}
                          >
                            {badge.label}
                          </span>
                        )}
                        <span className="font-mono text-[0.58rem] text-isle-text3">{formatTime(msg.createdAt)}</span>
                      </div>
                    )}
                    <div className="flex items-start gap-2">
                      <p className={cn("font-mono text-[0.75rem] leading-relaxed break-words flex-1", hasMention ? "text-isle-text1" : "text-isle-text2")}>
                        {renderMentions(msg.content, user?.username)}
                      </p>
                      {isGrouped && (
                        <span className="font-mono text-[0.54rem] text-isle-text3 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-0.5 whitespace-nowrap">
                          {formatTime(msg.createdAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  {canDelete && (
                    <button
                      onClick={() => deleteMessage(msg.id)}
                      className="opacity-0 group-hover:opacity-100 text-isle-text3 hover:text-red-400 transition-all flex-shrink-0 self-start p-0.5"
                    >
                      <Trash2 size={10} />
                    </button>
                  )}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}

        {/* ── DMs: friend list ── */}
        {panel === "dms" && !activeDmUserId && (
          <div
            className="flex-1 overflow-y-auto"
            style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(212,82,10,0.18) transparent" }}
          >
            {friends.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 opacity-35">
                <MessageCircle size={20} className="text-isle-text3" />
                <p className="font-mono text-[0.65rem] text-isle-text3 tracking-[3px] uppercase">
                  {friendsLoaded ? "No friends yet" : "Loading..."}
                </p>
                {friendsLoaded && (
                  <p className="font-mono text-[0.6rem] text-isle-text3 mt-0.5">
                    Visit a profile to add friends
                  </p>
                )}
              </div>
            ) : (
              <div className="py-1">
                {friends.map(f => {
                  const tcolor      = TIER_COLOR[f.tier] ?? "#666";
                  const unreadCount = dmUnread[f.userId] ?? 0;
                  return (
                    <button
                      key={f.userId}
                      onClick={() => openDm(f.userId, f.username)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.025] transition-colors border-b border-white/[0.03] text-left group"
                    >
                      <div
                        className="w-8 h-8 flex items-center justify-center flex-shrink-0 font-heading text-sm transition-all group-hover:scale-105"
                        style={{ background: `${tcolor}14`, border: `1px solid ${tcolor}28`, color: tcolor }}
                      >
                        {f.username[0].toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-[0.76rem] font-bold truncate" style={{ color: tcolor }}>
                          {f.username}
                        </p>
                        <p className="font-mono text-[0.59rem] text-isle-text3 uppercase tracking-[1px]">
                          {f.tier.replace(/_/g, " ")}
                        </p>
                      </div>
                      {unreadCount > 0 ? (
                        <span
                          className="flex-shrink-0 min-w-[18px] h-[18px] px-1 flex items-center justify-center font-mono text-[0.54rem] font-black text-black"
                          style={{ background: "#d4520a", clipPath: "polygon(0 0,calc(100% - 3px) 0,100% 3px,100% 100%,0 100%)" }}
                        >
                          {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                      ) : (
                        <ChevronRight size={11} className="text-isle-text3 opacity-0 group-hover:opacity-60 transition-opacity" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── DMs: conversation thread — bubble style ── */}
        {panel === "dms" && activeDmUserId && (
          <div
            className="flex-1 overflow-y-auto px-3 py-3 flex flex-col"
            style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(212,82,10,0.18) transparent" }}
          >
            {dmConvo.length === 0 && (
              <div className="flex flex-col items-center justify-center flex-1 gap-2 opacity-35">
                <MessageCircle size={18} className="text-isle-text3" />
                <p className="font-mono text-[0.65rem] text-isle-text3 tracking-[2px] uppercase">Start the conversation</p>
              </div>
            )}
            {dmConvo.map((msg, idx) => {
              const isOwn     = msg.senderId === user?.id;
              const prev      = dmConvo[idx - 1];
              const isGrouped = !!prev && prev.senderId === msg.senderId;

              return (
                <div
                  key={msg.id}
                  className={cn("flex gap-2 group", isOwn ? "flex-row-reverse" : "flex-row", isGrouped ? "mt-0.5" : "mt-3.5")}
                >
                  {/* Avatar or spacer */}
                  {!isGrouped ? (
                    <div
                      className="w-6 h-6 flex items-center justify-center flex-shrink-0 self-end font-heading text-xs"
                      style={isOwn
                        ? { background: "rgba(212,82,10,0.18)", border: "1px solid rgba(212,82,10,0.35)", color: "#d4520a" }
                        : { background: "rgba(90,170,48,0.12)", border: "1px solid rgba(90,170,48,0.25)", color: "#5aaa30" }
                      }
                    >
                      {msg.senderName[0].toUpperCase()}
                    </div>
                  ) : (
                    <div className="w-6 flex-shrink-0" />
                  )}

                  <div className={cn("flex flex-col max-w-[76%]", isOwn ? "items-end" : "items-start")}>
                    {!isGrouped && (
                      <span className="font-mono text-[0.56rem] text-isle-text3 mb-0.5 px-1">
                        {isOwn ? "Tú" : msg.senderName} · {formatTime(msg.createdAt)}
                      </span>
                    )}
                    <div
                      className="px-3 py-1.5 font-mono text-[0.74rem] leading-relaxed break-words"
                      style={isOwn
                        ? {
                            background: "rgba(212,82,10,0.16)",
                            border: "1px solid rgba(212,82,10,0.28)",
                            clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
                            color: "#f0dcd5",
                          }
                        : {
                            background: "rgba(255,255,255,0.05)",
                            border: "1px solid rgba(255,255,255,0.08)",
                            clipPath: "polygon(6px 0,100% 0,100% 100%,0 100%,0 6px)",
                            color: "#ccc",
                          }
                      }
                    >
                      {msg.content}
                    </div>
                    {isGrouped && (
                      <span className="font-mono text-[0.53rem] text-isle-text3 opacity-0 group-hover:opacity-100 transition-opacity mt-0.5 px-1">
                        {formatTime(msg.createdAt)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={dmBottomRef} />
          </div>
        )}

        {/* ── INPUT ── */}
        {showInput && (
          <div className="flex-shrink-0" style={{ borderTop: "1px solid rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.25)" }}>
            {/* Emoji picker */}
            {showEmoji && (
              <div
                className="px-2 pt-2 pb-1 grid grid-cols-10 gap-0.5"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
              >
                {EMOJI_LIST.map(e => (
                  <button
                    key={e}
                    onClick={() => { setInput(i => i + e); inputRef.current?.focus(); }}
                    className="text-[1rem] hover:scale-125 transition-transform leading-none py-0.5 rounded hover:bg-white/5"
                  >
                    {e}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2 px-3 py-2.5">
              <button
                onClick={() => setShowEmoji(v => !v)}
                className="flex-shrink-0 w-7 h-7 flex items-center justify-center transition-colors hover:bg-white/5"
                style={{ color: showEmoji ? "#5aaa30" : "rgba(255,255,255,0.2)" }}
              >
                <Smile size={14} />
              </button>
              <div className="flex-1 relative">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value.slice(0, maxChars))}
                  onKeyDown={handleKey}
                  placeholder={
                    panel === "dms" && activeDmUserId
                      ? `Mensaje a ${activeDmUsername}...`
                      : `Mensaje en #${activeRoom}...`
                  }
                  className="w-full font-mono text-[0.75rem] text-isle-text1 bg-transparent outline-none placeholder:text-isle-text3"
                />
                {input.length > maxChars * 0.8 && (
                  <span
                    className="absolute right-0 top-1/2 -translate-y-1/2 font-mono text-[0.55rem]"
                    style={{ color: input.length > maxChars * 0.95 ? "#f43f5e" : "#666" }}
                  >
                    {maxChars - input.length}
                  </span>
                )}
              </div>
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="flex-shrink-0 flex items-center justify-center w-8 h-8 text-black transition-all duration-150 hover:brightness-110 active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed"
                style={{
                  background: "#5aaa30",
                  clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
                }}
              >
                <Send size={12} />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
