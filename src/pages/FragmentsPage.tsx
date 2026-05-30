import { useState, useEffect } from "react";
import { Gem, ArrowUpRight, ArrowDownLeft, Calendar, Zap, Crown, Send, Loader2, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import { useAuthStore } from "@/stores/authStore";
import { fragmentsApi, type FragmentTx } from "@/lib/api";
import { FragmentIcon } from "@/components/svg/DinoSVGs";
import ConfirmModal from "@/components/ui/ConfirmModal";

const EARN_METHODS = [
  { icon: Calendar,    label: "Daily Login",       value: "+500",    desc: "Log in every day for your streak bonus",                color: "#d4520a" },
  { icon: Crown,       label: "Lone Survivor",      value: "+5,000",  desc: "Monthly Fossil grant with Lone Survivor Patreon tier",  color: "#4ade80" },
  { icon: Crown,       label: "Pack Hunter",         value: "+10,000", desc: "Monthly Fossil grant with Pack Hunter Patreon tier",    color: "#fb923c" },
  { icon: Crown,       label: "Alpha",               value: "+20,000", desc: "Monthly Fossil grant with Alpha Patreon tier",          color: "#f43f5e" },
  { icon: Crown,       label: "One Above All",        value: "+40,000", desc: "Monthly Fossil grant with the highest Patreon tier",   color: "#ffd700" },
  { icon: ShoppingBag, label: "Sell on Marketplace", value: "Varies",  desc: "Earn Fossils when your dino listings sell",            color: "#ff6b00" },
  { icon: Zap,         label: "Complete Quests",      value: "Varies",  desc: "Daily, weekly and permanent quest rewards",            color: "#00e5ff" },
];

export default function FragmentsPage() {
  const { user, adjustFragments } = useAuthStore();

  const [ledger,      setLedger]      = useState<FragmentTx[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(true);

  const [transferTo,  setTransferTo]  = useState("");
  const [transferAmt, setTransferAmt] = useState("");
  const [sending,     setSending]     = useState(false);
  const [error,       setError]       = useState("");
  const [confirmTransfer, setConfirmTransfer] = useState<{ to: string; amount: number } | null>(null);

  const balance = user?.fragments ?? 0;
  const totalEarned = ledger.filter(t => t.delta > 0).reduce((s, t) => s + t.delta, 0);
  const totalSpent  = ledger.filter(t => t.delta < 0).reduce((s, t) => s + Math.abs(t.delta), 0);

  useEffect(() => { document.title = "Fossils | The Pit"; }, []);

  useEffect(() => {
    fragmentsApi.ledger()
      .then(setLedger)
      .catch(() => {})
      .finally(() => setLedgerLoading(false));
  }, []);

  function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const amount = Number(transferAmt);

    if (!transferTo.trim()) { setError("Enter a recipient username."); return; }
    if (!amount || amount < 1) { setError("Amount must be at least 1."); return; }
    if (amount > balance) { setError("Insufficient Fossils."); return; }
    if (transferTo.trim().toLowerCase() === user?.username?.toLowerCase()) {
      setError("Cannot transfer to yourself."); return;
    }

    setConfirmTransfer({ to: transferTo.trim(), amount });
  }

  async function executeTransfer() {
    if (!confirmTransfer) return;
    const { to, amount } = confirmTransfer;
    setSending(true);
    try {
      await fragmentsApi.transfer(to, amount);
      adjustFragments(-amount);
      const newTx: FragmentTx = {
        id:         `local-${Date.now()}`,
        delta:      -amount,
        reason:     `Sent to ${to}`,
        created_at: new Date().toISOString(),
      };
      setLedger(prev => [newTx, ...prev]);
      setTransferTo("");
      setTransferAmt("");
      setConfirmTransfer(null);
      toast.success(`${amount.toLocaleString()} Fossils sent to ${to}.`);
    } catch (err: any) {
      const msg = err?.message ?? "Transfer failed";
      if (msg.includes("user_not_found")) setError("Player not found.");
      else if (msg.includes("insufficient")) setError("Insufficient Fossils.");
      else if (msg.includes("self")) setError("Cannot transfer to yourself.");
      else setError("Transfer failed. Please try again.");
      setConfirmTransfer(null);
    }
    setSending(false);
  }

  function fmtTime(iso: string) {
    const d = new Date(iso);
    const diff = Date.now() - d.getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  return (
    <AppLayout>
      {confirmTransfer && (
        <ConfirmModal
          title="Confirm Transfer"
          description={`Send ${confirmTransfer.amount.toLocaleString()} Fossils to ${confirmTransfer.to}? This cannot be undone.`}
          confirmLabel="Send Fossils"
          loading={sending}
          onConfirm={executeTransfer}
          onCancel={() => { if (!sending) setConfirmTransfer(null); }}
        />
      )}
      <div className="relative mb-8 overflow-hidden px-7 py-6" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(212,82,10,0.1) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(212,82,10,0.18)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #d4520a 0%, #e87a28 20%, rgba(212,82,10,0.15) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(212,82,10,0.45)",
        }} />
        <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Economy</p>
        <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Fossils</h1>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* Balance hero */}
        <div className="lg:col-span-2 clip-card p-8 relative overflow-hidden"
          style={{ background: "rgba(212,82,10,0.04)", border: "1px solid rgba(212,82,10,0.2)" }}>
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full pointer-events-none"
            style={{ background: "radial-gradient(ellipse, rgba(212,82,10,0.06) 0%, transparent 70%)", transform: "translate(30%,-30%)" }} />
          <div className="flex items-center gap-3 mb-2">
            <FragmentIcon size={20} color="#d4520a" />
            <p className="font-mono text-[0.78rem] tracking-[4px] uppercase text-isle-green">Current Balance</p>
          </div>
          <p className="font-heading text-[3.5rem] tracking-[3px] text-isle-green leading-none mb-1">
            {balance.toLocaleString()}
          </p>
          <p className="font-mono text-[0.78rem] tracking-[2px] text-isle-text3 uppercase">Fossils available</p>

          <div className="flex gap-6 mt-6 pt-6" style={{ borderTop: "1px solid rgba(212,82,10,0.15)" }}>
            <div>
              <p className="font-heading text-[1.4rem] text-isle-green">{totalEarned.toLocaleString()}</p>
              <p className="font-mono text-[0.69rem] tracking-[1.5px] uppercase text-isle-text3">Total Earned</p>
            </div>
            <div>
              <p className="font-heading text-[1.4rem] text-isle-red">{totalSpent.toLocaleString()}</p>
              <p className="font-mono text-[0.69rem] tracking-[1.5px] uppercase text-isle-text3">Total Spent</p>
            </div>
          </div>
        </div>

        {/* Transfer */}
        <div className="clip-card p-6" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="flex items-center gap-2 mb-5">
            <Send size={14} className="text-isle-text2" />
            <p className="font-mono text-[0.78rem] tracking-[3px] uppercase text-isle-text2">Transfer</p>
          </div>
          <form onSubmit={handleTransfer} className="flex flex-col gap-3">
            <div>
              <label className="font-mono text-[0.71rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">
                Recipient username
              </label>
              <input value={transferTo} onChange={e => { setTransferTo(e.target.value); setError(""); }}
                placeholder="PlayerName"
                className="w-full bg-isle-bg3 border border-white/10 px-3 py-2.5 font-mono text-[0.9rem] text-isle-text1 outline-none focus:border-isle-green/40 transition-colors duration-150"
                style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
            </div>
            <div>
              <label className="font-mono text-[0.71rem] tracking-[2px] uppercase text-isle-text3 block mb-1.5">
                Amount <span className="text-isle-text3/60">(max {balance.toLocaleString()})</span>
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2">
                  <FragmentIcon size={12} color="#d4520a" />
                </div>
                <input type="number" value={transferAmt} onChange={e => { setTransferAmt(e.target.value); setError(""); }}
                  placeholder="0" min={1} max={balance}
                  className="w-full bg-isle-bg3 border border-white/10 pl-8 pr-3 py-2.5 font-mono text-[0.9rem] text-isle-text1 outline-none focus:border-isle-green/40 transition-colors duration-150"
                  style={{ clipPath: "polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)" }} />
              </div>
            </div>

            {error && <p className="font-mono text-[0.72rem] text-isle-red">{error}</p>}

            <button type="submit" disabled={sending || !transferTo || !transferAmt}
              className="mt-1 px-4 py-2.5 font-mono text-[0.78rem] tracking-[2px] uppercase font-bold text-black bg-isle-green clip-btn transition-all duration-200 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
              {sending && <Loader2 size={12} className="animate-spin" />}
              {sending ? "Sending..." : "Send Fossils"}
            </button>
          </form>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Ledger */}
        <div className="clip-card p-6" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <p className="font-mono text-[0.78rem] tracking-[3px] uppercase text-isle-text2 mb-5">Transaction History</p>
          <div className="flex flex-col max-h-80 overflow-y-auto">
            {ledgerLoading ? (
              <div className="py-8 flex items-center justify-center">
                <Loader2 size={16} className="animate-spin text-isle-text3" />
              </div>
            ) : ledger.length === 0 ? (
              <p className="font-mono text-[0.75rem] text-isle-text3 py-4">No transactions yet.</p>
            ) : ledger.map((tx, i) => (
              <div key={tx.id} className="flex items-center gap-3 py-3"
                style={{ borderBottom: i < ledger.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                <div className="p-1.5 flex-shrink-0" style={{
                  background: tx.delta > 0 ? "rgba(212,82,10,0.1)" : "rgba(255,100,100,0.1)",
                  border: `1px solid ${tx.delta > 0 ? "rgba(212,82,10,0.25)" : "rgba(255,100,100,0.25)"}`,
                }}>
                  {tx.delta > 0
                    ? <ArrowUpRight size={12} className="text-isle-green" />
                    : <ArrowDownLeft size={12} style={{ color: "#ff6464" }} />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-mono text-[0.81rem] text-isle-text2 truncate">{tx.reason}</p>
                  <p className="font-mono text-[0.69rem] text-isle-text3">{fmtTime(tx.created_at)}</p>
                </div>
                <span className="font-mono text-[0.9rem] font-bold flex-shrink-0"
                  style={{ color: tx.delta > 0 ? "#d4520a" : "#ff6464" }}>
                  {tx.delta > 0 ? "+" : ""}{tx.delta.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Earn methods */}
        <div className="clip-card p-6" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <p className="font-mono text-[0.78rem] tracking-[3px] uppercase text-isle-text2 mb-5">Ways to Earn</p>
          <div className="flex flex-col gap-2">
            {EARN_METHODS.map(({ icon: Icon, label, value, desc, color }) => (
              <div key={label} className="flex items-center gap-3 px-4 py-3"
                style={{ background: `${color}08`, border: `1px solid ${color}20` }}>
                <Icon size={14} style={{ color }} />
                <div className="flex-1 min-w-0">
                  <p className="font-mono text-[0.79rem] tracking-[1px] uppercase" style={{ color }}>{label}</p>
                  <p className="font-mono text-[0.69rem] text-isle-text3">{desc}</p>
                </div>
                <span className="font-mono text-[0.85rem] font-bold flex-shrink-0" style={{ color }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
