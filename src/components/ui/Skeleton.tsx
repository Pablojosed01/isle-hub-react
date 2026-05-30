import { cn } from "@/lib/utils";

const SHIMMER = {
  background: "linear-gradient(90deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.09) 50%, rgba(255,255,255,0.04) 100%)",
  backgroundSize: "200% 100%",
  animation: "skeleton-shimmer 1.6s linear infinite",
} as const;

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={cn("flex-shrink-0", className)} style={{ ...SHIMMER, ...style }} />;
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-hidden", className)} style={{
      clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
      border: "1px solid rgba(255,255,255,0.05)",
      background: "rgba(255,255,255,0.02)",
    }}>
      <Skeleton className="w-full h-[130px]" />
      <div className="p-4 flex flex-col gap-2.5">
        <Skeleton className="h-4 rounded" style={{ width: "70%" }} />
        <Skeleton className="h-3 rounded" style={{ width: "45%" }} />
        <div className="flex items-center justify-between mt-1">
          <Skeleton className="h-5 rounded" style={{ width: "55px" }} />
          <Skeleton className="h-7 rounded" style={{ width: "48px" }} />
        </div>
      </div>
    </div>
  );
}

export function SkeletonRow({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-4 px-5 py-4", className)}
      style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
      <Skeleton className="h-4 rounded flex-shrink-0" style={{ width: "28px" }} />
      <Skeleton className="w-10 h-10 rounded-sm flex-shrink-0" />
      <div className="flex-1 flex flex-col gap-1.5">
        <Skeleton className="h-3.5 rounded" style={{ width: "120px" }} />
        <Skeleton className="h-3 rounded" style={{ width: "72px" }} />
      </div>
      <Skeleton className="h-4 rounded flex-shrink-0" style={{ width: "80px" }} />
    </div>
  );
}

export function SkeletonPodium({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-3 flex-1", className)}>
      <Skeleton className="w-8 h-8 rounded" />
      <div className="w-full overflow-hidden" style={{
        clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px))",
        border: "1px solid rgba(255,255,255,0.05)",
        background: "rgba(255,255,255,0.02)",
      }}>
        <div className="p-4 flex flex-col items-center gap-3">
          <Skeleton className="w-14 h-14 rounded-sm" />
          <Skeleton className="h-3.5 rounded" style={{ width: "80px" }} />
          <Skeleton className="h-4 rounded" style={{ width: "60px" }} />
        </div>
      </div>
      <Skeleton className="w-full h-16" />
    </div>
  );
}
