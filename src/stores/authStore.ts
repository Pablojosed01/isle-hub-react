import { create } from "zustand";
import type { UserRole, PatreonTier } from "@/types/auth";

interface AuthUser {
  id: string;
  username: string;
  avatar_url: string | null;
  role: UserRole;
  patreon_tier: PatreonTier;
  fragments: number;
  steam_id: string | null;
  discord_id: string | null;
  patreon_id: string | null;
  patreon_username: string | null;
}

export type { AuthUser };

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;

  setAuth: (user: AuthUser, token: string) => void;
  setLoading: (v: boolean) => void;
  clearAuth: () => void;
  updateToken: (token: string) => void;
  adjustFragments: (delta: number) => void;
  updateProfile: (partial: Partial<AuthUser>) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isLoading: true,

  setAuth: (user, accessToken) => set({ user, accessToken, isLoading: false }),
  setLoading: (isLoading) => set({ isLoading }),
  clearAuth: () => set({ user: null, accessToken: null, isLoading: false }),
  updateToken: (accessToken) => set({ accessToken }),
  adjustFragments: (delta) =>
    set((state) => ({
      user: state.user
        ? { ...state.user, fragments: Math.max(0, state.user.fragments + delta) }
        : null,
    })),
  updateProfile: (partial) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...partial } : null,
    })),
}));
