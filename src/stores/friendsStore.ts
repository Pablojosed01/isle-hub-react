import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Friend {
  id: string;
  username: string;
  species: string;
  online: boolean;
  lastSeen: string;
  tier: string;
}

export interface FriendRequest {
  id: string;
  username: string;
  species: string;
  direction: "incoming" | "outgoing";
}

interface FriendsState {
  friends: Friend[];
  requests: FriendRequest[];
  sendRequest: (username: string) => { ok: boolean; error?: string };
  acceptRequest: (id: string) => void;
  declineRequest: (id: string) => void;
  removeFriend: (id: string) => void;
}

const SPECIES_LIST = ["Carnotaurus", "Tyrannosaurus", "Spinosaurus", "Triceratops", "Giganotosaurus", "Dilophosaurus"];

export const useFriendsStore = create<FriendsState>()(
  persist(
    (set, get) => ({
      friends:  [],
      requests: [],

      sendRequest: (username: string) => {
        const state = get();
        const normalized = username.trim();

        if (!normalized) return { ok: false, error: "Enter a username." };
        if (state.friends.some(f => f.username.toLowerCase() === normalized.toLowerCase()))
          return { ok: false, error: "Already friends." };
        if (state.requests.some(r => r.username.toLowerCase() === normalized.toLowerCase()))
          return { ok: false, error: "Request already pending." };

        const req: FriendRequest = {
          id: crypto.randomUUID(),
          username: normalized,
          species: SPECIES_LIST[Math.floor(Math.random() * SPECIES_LIST.length)],
          direction: "outgoing",
        };
        set(s => ({ requests: [...s.requests, req] }));
        return { ok: true };
      },

      acceptRequest: (id: string) => {
        const req = get().requests.find(r => r.id === id);
        if (!req) return;

        const newFriend: Friend = {
          id: crypto.randomUUID(),
          username: req.username,
          species:  req.species,
          online:   false,
          lastSeen: "Now",
          tier:     "none",
        };
        set(s => ({
          requests: s.requests.filter(r => r.id !== id),
          friends:  [...s.friends, newFriend],
        }));
      },

      declineRequest: (id: string) =>
        set(s => ({ requests: s.requests.filter(r => r.id !== id) })),

      removeFriend: (id: string) =>
        set(s => ({ friends: s.friends.filter(f => f.id !== id) })),
    }),
    { name: "isle-friends", version: 2 }
  )
);
