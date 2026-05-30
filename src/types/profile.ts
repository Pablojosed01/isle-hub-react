export interface PublicProfile {
  id: string;
  username: string;
  avatar_url: string | null;
  role: "user" | "vip" | "moderator" | "admin";
  patreon_tier: "none" | "lone_survivor" | "pack_hunter" | "alpha" | "one_above_all";
  bio: string | null;
  member_since: string;
  reputation: number;
  review_count: number;
  total_sales: number;
  total_earned: number;
}

export interface SellerReview {
  id: string;
  reviewer_username: string;
  reviewer_tier: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface ProfileListing {
  id: string;
  species: string;
  rarity: "common" | "rare" | "legendary";
  level: number;
  price: number;
}
