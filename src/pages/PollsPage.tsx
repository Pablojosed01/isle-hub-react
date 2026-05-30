import { useState, useEffect } from "react";
import { BarChart3, Loader2, Clock, CheckCircle2, Users } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { pollsApi, type Poll } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function timeLeft(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Ended";
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  if (d > 0) return `${d}d ${h}h left`;
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 0) return `${h}h ${m}m left`;
  return `${m}m left`;
}

function PollCard({ poll, onVoted }: { poll: Poll; onVoted: (pollId: string, idx: number, newTotal: number, newCounts: number[]) => void }) {
  const { user } = useAuthStore();
  const [voting, setVoting] = useState<number | null>(null);
  const hasVoted = poll.my_vote !== null;
  const ended = poll.ends_at ? new Date(poll.ends_at) < new Date() : false;
  const showResults = hasVoted || ended || !user;

  async function vote(idx: number) {
    if (!user) { toast.error("Sign in to vote."); return; }
    if (voting !== null || ended) return;
    setVoting(idx);
    try {
      await pollsApi.vote(poll.id, idx);
      const newCounts = [...poll.option_counts];
      if (poll.my_vote !== null) newCounts[poll.my_vote] = Math.max(0, newCounts[poll.my_vote] - 1);
      newCounts[idx] = (newCounts[idx] ?? 0) + 1;
      const newTotal = newCounts.reduce((a, b) => a + b, 0);
      onVoted(poll.id, idx, newTotal, newCounts);
    } catch {
      toast.error("Failed to vote.");
    } finally {
      setVoting(null);
    }
  }

  const maxCount = Math.max(...poll.option_counts, 1);

  return (
    <div
      className="relative overflow-hidden transition-all duration-200"
      style={{
        clipPath: "polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)",
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-1">
          <h3 className="font-heading text-[1rem] tracking-[2px] uppercase" style={{ color: "var(--text-1)" }}>
            {poll.title}
          </h3>
          {ended ? (
            <span className="flex-shrink-0 font-mono text-[0.58rem] tracking-[2px] uppercase px-1.5 py-0.5"
              style={{ background: "rgba(255,255,255,0.05)", color: "#666" }}>
              Ended
            </span>
          ) : poll.ends_at ? (
            <span className="flex-shrink-0 font-mono text-[0.58rem] tracking-[2px] uppercase px-1.5 py-0.5 flex items-center gap-1"
              style={{ background: "rgba(0,229,255,0.08)", color: "#00e5ff", border: "1px solid rgba(0,229,255,0.2)" }}>
              <Clock size={8} />
              {timeLeft(poll.ends_at)}
            </span>
          ) : (
            <span className="flex-shrink-0 font-mono text-[0.58rem] tracking-[2px] uppercase px-1.5 py-0.5"
              style={{ background: "rgba(90,170,48,0.1)", color: "#5aaa30", border: "1px solid rgba(90,170,48,0.2)" }}>
              Open
            </span>
          )}
        </div>
        {poll.description && (
          <p className="font-mono text-[0.72rem] text-isle-text3 mb-4 leading-relaxed">{poll.description}</p>
        )}

        {/* Options */}
        <div className="flex flex-col gap-2 mt-4">
          {poll.options.map((opt, idx) => {
            const count  = poll.option_counts[idx] ?? 0;
            const pct    = poll.total_votes > 0 ? Math.round((count / poll.total_votes) * 100) : 0;
            const isMyVote = poll.my_vote === idx;
            const isWinner = ended && count === maxCount && count > 0;

            return (
              <button
                key={idx}
                onClick={() => !showResults && vote(idx)}
                disabled={showResults || voting !== null}
                className={cn(
                  "relative w-full text-left overflow-hidden transition-all duration-200",
                  !showResults && !voting && "hover:brightness-125 cursor-pointer",
                  showResults && "cursor-default"
                )}
                style={{
                  clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)",
                  background: isMyVote
                    ? "rgba(90,170,48,0.08)"
                    : "rgba(255,255,255,0.03)",
                  border: `1px solid ${isMyVote ? "rgba(90,170,48,0.3)" : "rgba(255,255,255,0.07)"}`,
                  padding: "10px 12px",
                }}
              >
                {/* Progress bar */}
                {showResults && (
                  <div
                    className="absolute inset-y-0 left-0 transition-all duration-700"
                    style={{
                      width: `${pct}%`,
                      background: isWinner
                        ? "rgba(90,170,48,0.15)"
                        : isMyVote
                        ? "rgba(90,170,48,0.08)"
                        : "rgba(255,255,255,0.03)",
                    }}
                  />
                )}
                <div className="relative flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {isMyVote && <CheckCircle2 size={11} style={{ color: "#5aaa30", flexShrink: 0 }} />}
                    {voting === idx && <Loader2 size={11} className="animate-spin flex-shrink-0 text-isle-green" />}
                    <span className="font-mono text-[0.78rem]" style={{ color: isMyVote ? "#5aaa30" : "var(--text-2)" }}>
                      {opt}
                    </span>
                  </div>
                  {showResults && (
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="font-mono text-[0.65rem] text-isle-text3">{count}</span>
                      <span className="font-mono text-[0.72rem] font-bold min-w-[3ch] text-right"
                        style={{ color: isWinner ? "#5aaa30" : isMyVote ? "#5aaa30" : "rgba(255,255,255,0.5)" }}>
                        {pct}%
                      </span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 mt-3 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          <div className="flex items-center gap-1.5 font-mono text-[0.62rem] text-isle-text3">
            <Users size={9} />
            {poll.total_votes} vote{poll.total_votes !== 1 ? "s" : ""}
          </div>
          {!user && (
            <span className="font-mono text-[0.6rem] text-isle-text3 ml-auto">Sign in to vote</span>
          )}
          {hasVoted && !ended && (
            <span className="font-mono text-[0.6rem] ml-auto" style={{ color: "#5aaa30" }}>You voted</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PollsPage() {
  const [polls, setPolls]   = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    pollsApi.list()
      .then(setPolls)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function handleVoted(pollId: string, idx: number, newTotal: number, newCounts: number[]) {
    setPolls(prev => prev.map(p =>
      p.id === pollId
        ? { ...p, my_vote: idx, total_votes: newTotal, option_counts: newCounts }
        : p
    ));
  }

  return (
    <AppLayout>
      {/* Header */}
      <div className="relative mb-8 overflow-hidden px-7 py-6"
        style={{
          clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
          background: "linear-gradient(125deg, rgba(0,229,255,0.07) 0%, rgba(6,9,4,0.92) 60%)",
          border: "1px solid rgba(0,229,255,0.14)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg, #00e5ff 0%, rgba(0,229,255,0.3) 40%, transparent 100%)", boxShadow: "0 0 14px rgba(0,229,255,0.3)" }} />
        <div>
          <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Community</p>
          <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Polls</h1>
          <p className="font-mono text-[0.75rem] text-isle-text3 mt-2">Vote on community decisions and server settings.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 size={24} className="animate-spin text-isle-text3" />
        </div>
      ) : polls.length === 0 ? (
        <div className="py-24 flex flex-col items-center justify-center text-center"
          style={{ border: "1px dashed rgba(255,255,255,0.08)" }}>
          <BarChart3 size={32} className="mb-4 opacity-20 text-isle-text3" />
          <p className="font-heading text-[1.1rem] tracking-[3px] uppercase text-isle-text3 mb-2">No polls right now</p>
          <p className="font-mono text-[0.75rem] text-isle-text3 opacity-60">Check back soon for community votes.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4 max-w-2xl">
          {polls.map(p => (
            <PollCard key={p.id} poll={p} onVoted={handleVoted} />
          ))}
        </div>
      )}
    </AppLayout>
  );
}
