import { useState, useEffect, useCallback } from "react";
import { Loader2, CheckCircle2, Circle, Lock } from "lucide-react";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import { questsApi, type Quest } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";

type Tab = "daily" | "weekly" | "permanent";

const RARITY_COLOR: Record<string, string> = {
  common: "#aaa", uncommon: "#5aaa30", rare: "#00e5ff", legendary: "#ffd700",
};
const RARITY_BG: Record<string, string> = {
  common: "rgba(170,170,170,0.08)", uncommon: "rgba(90,170,48,0.08)",
  rare: "rgba(0,229,255,0.08)", legendary: "rgba(255,215,0,0.08)",
};
const TYPE_LABEL: Record<Tab, string> = {
  daily: "Daily", weekly: "Weekly", permanent: "Permanent",
};

function resetLabel(type: Tab): string {
  const now = new Date();
  if (type === "daily") {
    const next = new Date(now);
    next.setUTCHours(24, 0, 0, 0);
    const diff = next.getTime() - now.getTime();
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `Resets in ${h}h ${m}m`;
  }
  if (type === "weekly") {
    const day = now.getDay();
    const daysUntilMon = day === 0 ? 1 : 8 - day;
    return `Resets in ${daysUntilMon}d`;
  }
  return "Never resets";
}

function QuestCard({ quest, onClaim }: { quest: Quest; onClaim: (id: string) => Promise<void> }) {
  const [claiming, setClaiming] = useState(false);
  const pct = Math.min(100, Math.round((quest.progress / quest.objective_count) * 100));
  const done = quest.progress >= quest.objective_count;
  const color = RARITY_COLOR[quest.rarity];

  async function handleClaim() {
    setClaiming(true);
    await onClaim(quest.id);
    setClaiming(false);
  }

  return (
    <div className="relative p-5 transition-all"
      style={{
        background: quest.claimed ? "rgba(255,255,255,0.02)" : RARITY_BG[quest.rarity],
        border: `1px solid ${quest.claimed ? "rgba(255,255,255,0.06)" : color + "30"}`,
        clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)",
        opacity: quest.claimed ? 0.55 : 1,
      }}>
      {/* Rarity badge */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <span className="font-mono text-[0.6rem] tracking-[3px] uppercase px-2 py-0.5 mr-2"
            style={{ background: color + "15", color, border: `1px solid ${color}30` }}>
            {quest.rarity}
          </span>
          <span className="font-mono text-[0.6rem] tracking-[2px] uppercase text-isle-text3">
            {quest.type}
          </span>
        </div>
        {quest.claimed ? (
          <CheckCircle2 size={16} style={{ color: "#5aaa30", flexShrink: 0 }} />
        ) : done ? (
          <Circle size={16} style={{ color, flexShrink: 0 }} className="animate-pulse" />
        ) : null}
      </div>

      <h3 className="font-heading text-[1rem] tracking-[2px] uppercase text-isle-text1 mb-1">
        {quest.title}
      </h3>
      <p className="font-mono text-[0.75rem] text-isle-text3 mb-4">{quest.description}</p>

      {/* Progress */}
      {quest.objective_count > 1 && (
        <div className="mb-4">
          <div className="flex justify-between mb-1">
            <span className="font-mono text-[0.65rem] text-isle-text3">Progress</span>
            <span className="font-mono text-[0.65rem]" style={{ color }}>
              {quest.progress}/{quest.objective_count}
            </span>
          </div>
          <div className="h-1.5 w-full" style={{ background: "rgba(255,255,255,0.06)" }}>
            <div className="h-full transition-all duration-500"
              style={{ width: `${pct}%`, background: color }} />
          </div>
        </div>
      )}

      {/* Reward + claim */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[0.75rem]" style={{ color: "#d4520a" }}>◆</span>
          <span className="font-mono text-[0.8rem] font-bold" style={{ color: "#d4520a" }}>
            +{quest.reward_fragments.toLocaleString()}
          </span>
          <span className="font-mono text-[0.65rem] text-isle-text3">Fossils</span>
        </div>

        {!quest.claimed && (
          <button
            onClick={handleClaim}
            disabled={!done || claiming}
            className={cn(
              "flex items-center gap-1.5 px-4 py-1.5 font-mono text-[0.72rem] tracking-[2px] uppercase transition-all",
              done && !claiming
                ? "text-black font-bold"
                : "text-isle-text3 cursor-not-allowed"
            )}
            style={{
              background: done && !claiming ? color : "rgba(255,255,255,0.05)",
              clipPath: "polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%)",
            }}>
            {claiming ? <Loader2 size={11} className="animate-spin" /> :
              done ? "Claim" : <><Lock size={10} /> {pct}%</>}
          </button>
        )}
      </div>
    </div>
  );
}

export default function QuestsPage() {
  const { user, adjustFragments } = useAuthStore();
  const [tab, setTab]       = useState<Tab>("daily");
  const [quests, setQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try { setQuests(await questsApi.list()); }
    catch { toast.error("Failed to load quests."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleClaim(id: string) {
    try {
      const { reward, newBalance } = await questsApi.claim(id);
      setQuests(prev => prev.map(q => q.id === id ? { ...q, claimed: true } : q));
      adjustFragments(reward);
      toast.success(`+${reward.toLocaleString()} Fossils claimed!`);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to claim quest.");
    }
  }

  const filtered = quests.filter(q => q.type === tab);
  const claimedCount = filtered.filter(q => q.claimed).length;

  return (
    <AppLayout>
      <div className="relative mb-8 overflow-hidden px-7 py-6" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(0,229,255,0.07) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(0,229,255,0.14)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #00e5ff 0%, #33eeff 20%, rgba(0,229,255,0.12) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(0,229,255,0.35)",
        }} />
        <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Objectives</p>
        <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Quests</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 mb-6" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        {(["daily", "weekly", "permanent"] as Tab[]).map(t => {
          const count = quests.filter(q => q.type === t && !q.claimed).length;
          return (
            <button key={t} onClick={() => setTab(t)}
              className={cn(
                "px-5 py-3 font-mono text-[0.78rem] tracking-[2px] uppercase transition-all flex items-center gap-2",
                tab === t
                  ? "text-isle-green border-b-2 border-isle-green"
                  : "text-isle-text3 hover:text-isle-text1 border-b-2 border-transparent"
              )}>
              {TYPE_LABEL[t]}
              {count > 0 && (
                <span className="text-[0.6rem] px-1.5 py-0.5 rounded-full font-bold"
                  style={{ background: "rgba(90,170,48,0.2)", color: "#5aaa30" }}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Completion summary */}
      {filtered.length > 0 && (
        <div className="mb-6 p-4 flex items-center gap-4" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono text-[0.67rem] tracking-[2px] uppercase text-isle-text3">{resetLabel(tab)}</span>
              <span className="font-mono text-[0.67rem] tracking-[2px] uppercase" style={{ color: claimedCount === filtered.length ? "#5aaa30" : "rgba(255,255,255,0.3)" }}>
                {claimedCount}/{filtered.length} claimed
              </span>
            </div>
            <div className="h-1.5 w-full bg-white/10">
              <div className="h-full transition-all duration-700"
                style={{
                  width: `${filtered.length > 0 ? (claimedCount / filtered.length) * 100 : 0}%`,
                  background: claimedCount === filtered.length ? "linear-gradient(90deg,#5aaa30,#7acc44)" : "linear-gradient(90deg,#d4520a,#e87a28)",
                  boxShadow: claimedCount === filtered.length ? "0 0 8px rgba(90,170,48,0.5)" : "0 0 8px rgba(212,82,10,0.3)",
                }} />
            </div>
          </div>
          {claimedCount === filtered.length && filtered.length > 0 && (
            <div className="flex items-center gap-1.5 flex-shrink-0 px-3 py-1.5"
              style={{ background: "rgba(90,170,48,0.1)", border: "1px solid rgba(90,170,48,0.3)" }}>
              <CheckCircle2 size={12} style={{ color: "#5aaa30" }} />
              <span className="font-mono text-[0.65rem] tracking-[1.5px] uppercase" style={{ color: "#5aaa30" }}>All done!</span>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 size={20} className="animate-spin text-isle-text3" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">
            No {tab} quests available
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(q => (
            <QuestCard key={q.id} quest={q} onClaim={handleClaim} />
          ))}
        </div>
      )}
    </AppLayout>
  );
}
