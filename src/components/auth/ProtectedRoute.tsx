import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import type { UserRole } from "@/types/auth";

interface Props {
  children: React.ReactNode;
  requiredRole?: UserRole;
}

export default function ProtectedRoute({ children, requiredRole }: Props) {
  const { user, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-isle-bg1 flex items-center justify-center">
        <div className="font-mono text-[0.81rem] tracking-[6px] uppercase text-isle-green animate-pulse">
          // Authenticating...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const ROLE_RANK: Record<UserRole, number> = { user: 0, vip: 1, moderator: 2, admin: 3 };
  if (requiredRole && ROLE_RANK[user.role] < ROLE_RANK[requiredRole]) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
