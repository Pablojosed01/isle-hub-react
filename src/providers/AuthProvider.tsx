import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useNotificationStore } from "@/stores/notificationStore";
import { authApi, configureApi } from "@/lib/api";

function AuthLoadingScreen() {
  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
      style={{ background: "#0e0e0e" }}
    >
      <div className="flex flex-col items-center gap-5">
        <div className="relative w-10 h-10">
          <div
            className="absolute inset-0 rounded-full border border-isle-green/20 animate-ping"
            style={{ animationDuration: "1.4s" }}
          />
          <div className="absolute inset-[6px] rounded-full bg-isle-green/30 animate-pulse" />
        </div>
        <p className="font-mono text-[0.7rem] tracking-[4px] uppercase text-isle-text3">
          Authenticating...
        </p>
      </div>
    </div>
  );
}

const REFRESH_INTERVAL_MS = 12 * 60 * 1000; // 12 min (access token is 15 min)

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setAuth, clearAuth, setLoading, updateToken, accessToken, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const refreshTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  function handleUnauthorized() {
    clearAuth();
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    configureApi({
      getToken: () => useAuthStore.getState().accessToken,
      onUnauthorized: handleUnauthorized,
    });
  }, []);

  // On mount: try to restore session via refresh token cookie
  useEffect(() => {
    async function bootstrap() {
      setLoading(true);
      try {
        const { accessToken: token } = await authApi.refresh();
        updateToken(token);

        const me = await authApi.me();
        setAuth(
          {
            id: me.id,
            username: me.username,
            avatar_url: me.avatar_url,
            role: me.role as never,
            patreon_tier: me.patreon_tier as never,
            fragments: me.fragments,
            steam_id: me.steam_id,
            discord_id: me.discord_id,
            patreon_id: me.patreon_id,
          },
          token
        );
        useNotificationStore.getState().load();
      } catch {
        clearAuth();
      }
    }

    bootstrap();
  }, []);

  // Proactive token refresh while logged in
  useEffect(() => {
    if (!accessToken) return;

    refreshTimer.current = setInterval(async () => {
      try {
        const { accessToken: token } = await authApi.refresh();
        updateToken(token);
      } catch {
        clearAuth();
      }
    }, REFRESH_INTERVAL_MS);

    return () => {
      if (refreshTimer.current) clearInterval(refreshTimer.current);
    };
  }, [!!accessToken]);

  if (isLoading) return <AuthLoadingScreen />;
  return <>{children}</>;
}
