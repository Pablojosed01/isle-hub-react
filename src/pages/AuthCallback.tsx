import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { authApi } from "@/lib/api";

/**
 * Backend redirects here after OAuth with #token=<accessToken> in the URL fragment.
 * We read the token from the fragment (never sent to any server), hydrate user state,
 * then redirect to dashboard. The fragment is immediately cleared from the URL.
 */
export default function AuthCallback() {
  const navigate = useNavigate();
  const { setAuth, clearAuth } = useAuthStore();

  useEffect(() => {
    async function handleCallback() {
      const hash = window.location.hash.slice(1);
      const params = new URLSearchParams(hash);
      const token = params.get("token");

      // Remove the token from the URL immediately
      window.history.replaceState(null, "", window.location.pathname);

      if (!token) {
        clearAuth();
        navigate("/login?error=no_token", { replace: true });
        return;
      }

      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:4000"}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });

        if (!res.ok) {
          clearAuth();
          navigate("/login?error=auth_failed", { replace: true });
          return;
        }

        const me = await res.json();

        setAuth(
          {
            id: me.id,
            username: me.username,
            avatar_url: me.avatar_url,
            role: me.role,
            patreon_tier: me.patreon_tier,
            fragments: me.fragments,
            steam_id: me.steam_id,
            discord_id: me.discord_id,
            patreon_id: me.patreon_id,
          },
          token
        );

        const patreonLinked = params.get("patreon") === "linked";
        navigate(patreonLinked ? "/dashboard?patreon=linked" : "/dashboard", { replace: true });
      } catch {
        clearAuth();
        navigate("/login?error=auth_failed", { replace: true });
      }
    }

    handleCallback();
  }, []);

  return (
    <div className="min-h-screen bg-isle-bg1 flex flex-col items-center justify-center gap-4">
      <div
        className="w-10 h-10 border-2 border-isle-green border-t-transparent rounded-full"
        style={{ animation: "spin 0.7s linear infinite" }}
      />
      <p className="font-mono text-[0.81rem] tracking-[6px] uppercase text-isle-green">
        // Establishing session...
      </p>
    </div>
  );
}
