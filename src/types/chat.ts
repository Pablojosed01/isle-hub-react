export type ChatRoom = "general" | "trading" | "recruitment";

export interface ChatMessage {
  id: string;
  userId: string;
  username: string;
  tier: string;
  role: string;
  packTag?: string;
  content: string;
  room: ChatRoom;
  createdAt: string;
}

export interface DmMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderTier: string;
  receiverId: string;
  content: string;
  createdAt: string;
  read: boolean;
}

export interface ServerToClientEvents {
  "chat:message":  (msg: ChatMessage) => void;
  "chat:history":  (msgs: ChatMessage[]) => void;
  "chat:online":   (count: number) => void;
  "chat:deleted":  (msgId: string) => void;
  "chat:error":    (reason: string) => void;
  "dm:message":    (msg: DmMessage) => void;
  "dm:history":    (payload: { withUserId: string; messages: DmMessage[] }) => void;
  "dm:unread":     (counts: Record<string, number>) => void;
}

export interface ClientToServerEvents {
  "chat:join":    (room: ChatRoom) => void;
  "chat:message": (data: { room: ChatRoom; content: string }) => void;
  "chat:delete":  (msgId: string) => void;
  "dm:send":      (data: { toUserId: string; content: string }) => void;
  "dm:history":   (data: { withUserId: string }) => void;
  "dm:unread":    () => void;
}
