import { useState, useEffect, useRef } from "react";
import { Search, UserCircle, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { profileApi } from "@/lib/api";

type UserResult = {
  id: string; username: string; avatar_url: string | null;
  role: string; patreon_tier: string; total_sales: number;
};

const TIER_COLOR: Record<string, string> = {
  none: "#555", lone_survivor: "#4ade80", pack_hunter: "#fb923c", alpha: "#f43f5e", one_above_all: "#ffd700",
};
const ROLE_COLOR: Record<string, string> = {
  moderator: "#00e5ff", admin: "#d4520a", vip: "#ffd700",
};

export default function SearchPage() {
  const [query,      setQuery]      = useState("");
  const [tierFilter, setTier]       = useState("all");
  const [roleFilter, setRole]       = useState("all");
  const [results,    setResults]    = useState<UserResult[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function fetchResults(q: string, tier: string, role: string) {
    setLoading(true);
    setError(false);
    profileApi.search({ q: q || undefined, tier, role })
      .then(data => { setResults(data); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }

  // Initial load
  useEffect(() => {
    fetchResults("", "all", "all");
  }, []);

  // Debounced search on query change
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchResults(query, tierFilter, roleFilter);
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, tierFilter, roleFilter]);

  return (
    <AppLayout>
      <div className="mb-8">
        <p className="font-mono text-[0.75rem] tracking-[5px] uppercase text-isle-green mb-1">// Community</p>
        <h1 className="font-heading text-[2.2rem] tracking-[3px] uppercase text-isle-text1">Find Players</h1>
      </div>

      {/* Search + filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="flex-1 relative min-w-[200px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-isle-text3" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by username..."
            className="w-full bg-isle-bg3 border border-white/10 pl-8 pr-4 py-2.5 font-mono text-[0.85rem] text-isle-text1 outline-none focus:border-isle-green/30 transition-colors"
            style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }}
          />
        </div>
        <select value={tierFilter} onChange={e => setTier(e.target.value)}
          className="bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.81rem] text-isle-text2 outline-none cursor-pointer">
          {[
            ["all", "All Tiers"], ["none", "No Tier"],
            ["lone_survivor", "Lone Survivor"], ["pack_hunter", "Pack Hunter"],
            ["alpha", "Alpha"], ["one_above_all", "One Above All"],
          ].map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </select>
        <select value={roleFilter} onChange={e => setRole(e.target.value)}
          className="bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.81rem] text-isle-text2 outline-none cursor-pointer">
          {["all", "user", "moderator", "admin"].map(r => (
            <option key={r} value={r}>{r === "all" ? "All Roles" : r.charAt(0).toUpperCase() + r.slice(1)}</option>
          ))}
        </select>
      </div>

      {/* Status line */}
      <div className="flex items-center gap-2 mb-4 h-5">
        {loading ? (
          <Loader2 size={12} className="animate-spin text-isle-text3" />
        ) : (
          <p className="font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-text3">
            {error ? "Failed to load players" : `${results.length} player${results.length !== 1 ? "s" : ""} found`}
          </p>
        )}
      </div>

      {/* Results */}
      {!loading && results.length === 0 && !error ? (
        <div className="py-20 text-center">
          <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">No players match your search</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(loading ? Array.from({ length: 6 }) : results).map((u, i) => {
            if (loading) {
              return (
                <div key={i} className="animate-pulse h-[88px]"
                  style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)" }} />
              );
            }
            const user = u as UserResult;
            const tierColor = TIER_COLOR[user.patreon_tier] ?? "#555";
            const roleColor = ROLE_COLOR[user.role];
            return (
              <Link key={user.id} to={`/profile/${user.username}`}
                className="group block transition-all duration-200 hover:-translate-y-0.5"
                style={{
                  clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}>
                <div className="p-5 flex items-center gap-4">
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt=""
                      className="w-12 h-12 rounded-sm object-cover flex-shrink-0"
                      style={{ border: `1px solid ${tierColor}30` }} />
                  ) : (
                    <div className="w-12 h-12 flex items-center justify-center flex-shrink-0"
                      style={{ background: `${tierColor}12`, border: `1px solid ${tierColor}30` }}>
                      <UserCircle size={22} style={{ color: tierColor }} />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <p className="font-mono text-[0.94rem] text-isle-text1 group-hover:text-isle-green transition-colors truncate">
                        {user.username}
                      </p>
                      {roleColor && (
                        <span className="font-mono text-[0.56rem] tracking-[1.5px] uppercase px-1.5 py-0.5 flex-shrink-0"
                          style={{ background: `${roleColor}15`, border: `1px solid ${roleColor}30`, color: roleColor }}>
                          {user.role}
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[0.69rem] tracking-[1.5px] uppercase capitalize mb-2"
                      style={{ color: tierColor }}>
                      {user.patreon_tier === "none" ? "No Tier" : user.patreon_tier.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}
                    </p>
                    <span className="font-mono text-[0.62rem] text-isle-text3">
                      {user.total_sales} sale{user.total_sales !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
