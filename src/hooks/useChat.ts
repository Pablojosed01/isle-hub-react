import { useState, useEffect, useRef, useCallback } from "react";
import { useAuthStore } from "@/stores/authStore";
import { useNotificationStore } from "@/stores/notificationStore";
import type { ChatMessage, DmMessage, ChatRoom } from "@/types/chat";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

const now = () => new Date().toISOString();

const EMPTY: Record<ChatRoom, ChatMessage[]> = { general: [], trading: [], recruitment: [] };

export function useChat() {
  const { accessToken, user } = useAuthStore();
  const { pushLocal, load: loadNotifications, loaded } = useNotificationStore();
  const [messages, setMessages]         = useState<Record<ChatRoom, ChatMessage[]>>(EMPTY);
  const [onlineCount, setOnlineCount]   = useState(47);
  const [connected, setConnected]       = useState(false);
  const [activeRoom, setActiveRoom]     = useState<ChatRoom>("general");
  const [dmMessages, setDmMessages]     = useState<Record<string, DmMessage[]>>({});
  const [dmUnread, setDmUnread]         = useState<Record<string, number>>({});
  const [activeDmUserId, setActiveDmUserId]     = useState<string | null>(null);
  const [activeDmUsername, setActiveDmUsername] = useState<string | null>(null);
  const socketRef        = useRef<ReturnType<typeof import("socket.io-client")["io"]> | null>(null);
  const activeDmUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (accessToken && !loaded) loadNotifications();
  }, [accessToken, loaded, loadNotifications]);

  useEffect(() => {
    if (!accessToken) return;

    let sock: typeof socketRef.current;
    const userId = user?.id;

    async function connect() {
      try {
        const { io } = await import("socket.io-client");
        sock = io(API_BASE, {
          auth: { token: accessToken },
          transports: ["polling"],
          reconnectionAttempts: 5,
          timeout: 10000,
        });

        sock.on("connect", () => {
          setConnected(true);
          sock!.emit("chat:join", activeRoom);
          sock!.emit("dm:unread");
        });

        sock.on("connect_error", () => setConnected(false));

        sock.on("chat:history", (msgs: ChatMessage[]) => {
          setMessages(prev => ({ ...prev, [activeRoom]: msgs }));
        });

        sock.on("chat:message", (msg: ChatMessage) => {
          setMessages(prev => ({
            ...prev,
            [msg.room]: [...(prev[msg.room] ?? []), msg],
          }));
        });

        sock.on("chat:online", (count: number) => setOnlineCount(count));

        sock.on("notification:new", (payload: any) => {
          pushLocal({
            id:        payload.id ?? `srv-${Date.now()}`,
            type:      payload.type,
            title:     payload.title,
            body:      payload.body,
            href:      payload.href,
            createdAt: payload.createdAt ?? new Date().toISOString(),
          });
        });

        sock.on("chat:deleted", (msgId: string) => {
          setMessages(prev => {
            const updated = { ...prev };
            (Object.keys(updated) as ChatRoom[]).forEach(room => {
              updated[room] = updated[room].filter(m => m.id !== msgId);
            });
            return updated;
          });
        });

        sock.on("dm:message", (msg: DmMessage) => {
          const otherId = msg.senderId === userId ? msg.receiverId : msg.senderId;
          setDmMessages(prev => ({
            ...prev,
            [otherId]: [...(prev[otherId] ?? []), msg],
          }));
          if (msg.senderId !== userId && activeDmUserIdRef.current !== otherId) {
            setDmUnread(prev => ({ ...prev, [otherId]: (prev[otherId] ?? 0) + 1 }));
          }
        });

        sock.on("dm:history", (payload: { withUserId: string; messages: DmMessage[] }) => {
          setDmMessages(prev => ({ ...prev, [payload.withUserId]: payload.messages }));
          setDmUnread(prev => ({ ...prev, [payload.withUserId]: 0 }));
        });

        sock.on("dm:unread", (counts: Record<string, number>) => {
          setDmUnread(counts);
        });

        socketRef.current = sock;
      } catch {
        setConnected(false);
      }
    }

    connect();

    return () => {
      if (sock) sock.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [accessToken]);

  useEffect(() => {
    if (connected && socketRef.current) {
      socketRef.current.emit("chat:join", activeRoom);
    }
  }, [activeRoom, connected]);

  const sendMessage = useCallback((content: string) => {
    const trimmed = content.trim().slice(0, 500);
    if (!trimmed || !user) return;

    if (connected && socketRef.current) {
      socketRef.current.emit("chat:message", { room: activeRoom, content: trimmed });
    } else {
      const msg: ChatMessage = {
        id: `local-${Date.now()}`,
        userId: user.id,
        username: user.username,
        tier: user.patreon_tier,
        role: user.role,
        content: trimmed,
        room: activeRoom,
        createdAt: now(),
      };
      setMessages(prev => ({ ...prev, [activeRoom]: [...prev[activeRoom], msg] }));
    }
  }, [connected, activeRoom, user]);

  const deleteMessage = useCallback((msgId: string) => {
    if (connected && socketRef.current) {
      socketRef.current.emit("chat:delete", msgId);
    } else {
      setMessages(prev => {
        const updated = { ...prev };
        (Object.keys(updated) as ChatRoom[]).forEach(room => {
          updated[room] = updated[room].filter(m => m.id !== msgId);
        });
        return updated;
      });
    }
  }, [connected]);

  const openDm = useCallback((userId: string, username: string) => {
    activeDmUserIdRef.current = userId;
    setActiveDmUserId(userId);
    setActiveDmUsername(username);
    if (socketRef.current) {
      socketRef.current.emit("dm:history", { withUserId: userId });
    }
  }, []);

  const closeDm = useCallback(() => {
    activeDmUserIdRef.current = null;
    setActiveDmUserId(null);
    setActiveDmUsername(null);
  }, []);

  const sendDm = useCallback((content: string) => {
    const trimmed = content.trim().slice(0, 2000);
    if (!trimmed || !activeDmUserIdRef.current) return;
    if (connected && socketRef.current) {
      socketRef.current.emit("dm:send", { toUserId: activeDmUserIdRef.current, content: trimmed });
    }
  }, [connected]);

  const totalDmUnread = Object.values(dmUnread).reduce((a, b) => a + b, 0);

  return {
    messages, onlineCount, connected, activeRoom, setActiveRoom, sendMessage, deleteMessage,
    dmMessages, dmUnread, totalDmUnread, activeDmUserId, activeDmUsername, openDm, closeDm, sendDm,
  };
}
