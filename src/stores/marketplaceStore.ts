import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Rarity = "common" | "rare" | "legendary";

export interface Listing {
  id: string;
  species: string;
  rarity: Rarity;
  level: number;
  price: number;
  seller: string;
  sellerId: string;
  createdAt: string;
}

interface MarketplaceState {
  listings: Listing[];
  addListing: (l: Omit<Listing, "id" | "createdAt">) => Listing;
  removeListing: (id: string) => void;
  buyListing: (id: string) => Listing | null;
}

export const SELLER_REP: Record<string, number> = {};

export const useMarketplaceStore = create<MarketplaceState>()(
  persist(
    (set, get) => ({
      listings: [],

      addListing: (l) => {
        const listing: Listing = { ...l, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
        set((state) => ({ listings: [listing, ...state.listings] }));
        return listing;
      },

      removeListing: (id) =>
        set((state) => ({ listings: state.listings.filter((l) => l.id !== id) })),

      buyListing: (id) => {
        const listing = get().listings.find((l) => l.id === id) ?? null;
        if (listing) set((state) => ({ listings: state.listings.filter((l) => l.id !== id) }));
        return listing;
      },
    }),
    { name: "isle-marketplace", version: 2 }
  )
);
