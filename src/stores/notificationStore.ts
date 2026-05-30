import { create } from "zustand";
import { notificationsApi, type ApiNotification } from "@/lib/api";

export type NotifType = "sale" | "friend_request" | "fragment_received" | "system" | "review" | "announcement";

export interface Notification {
  id: string;
  type: NotifType;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  href?: string;
}

function fromApi(n: ApiNotification): Notification {
  return {
    id:        n.id,
    type:      n.type as NotifType,
    title:     n.title,
    body:      n.body,
    read:      n.read,
    createdAt: n.created_at,
    href:      n.href ?? undefined,
  };
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  loaded: boolean;
  load: () => Promise<void>;
  pushLocal: (n: Omit<Notification, "read">) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  dismiss: (id: string) => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loaded: false,

  load: async () => {
    try {
      const data = await notificationsApi.list();
      const notifications = data.map(fromApi);
      set({ notifications, unreadCount: notifications.filter(n => !n.read).length, loaded: true });
    } catch {
      set({ loaded: true });
    }
  },

  // Called when a socket push arrives — add to top without hitting the API
  pushLocal: (n) =>
    set(state => {
      const notif: Notification = { ...n, read: false };
      const next = [notif, ...state.notifications];
      return { notifications: next, unreadCount: next.filter(x => !x.read).length };
    }),

  markRead: (id) => {
    notificationsApi.read(id).catch(() => {});
    set(state => {
      const next = state.notifications.map(n => n.id === id ? { ...n, read: true } : n);
      return { notifications: next, unreadCount: next.filter(x => !x.read).length };
    });
  },

  markAllRead: () => {
    notificationsApi.readAll().catch(() => {});
    set(state => ({
      notifications: state.notifications.map(n => ({ ...n, read: true })),
      unreadCount: 0,
    }));
  },

  dismiss: (id) => {
    notificationsApi.dismiss(id).catch(() => {});
    set(state => {
      const next = state.notifications.filter(n => n.id !== id);
      return { notifications: next, unreadCount: next.filter(x => !x.read).length };
    });
  },
}));
