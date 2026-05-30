import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Transaction {
  id: string;
  delta: number;
  reason: string;
  time: string;
  type: "credit" | "debit";
}

interface FragmentsState {
  ledger: Transaction[];
  addTransaction: (delta: number, reason: string) => void;
}

export const useFragmentsStore = create<FragmentsState>()(
  persist(
    (set) => ({
      ledger: [],

      addTransaction: (delta: number, reason: string) => {
        const tx: Transaction = {
          id:    crypto.randomUUID(),
          delta,
          reason,
          time:  new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
          type:  delta >= 0 ? "credit" : "debit",
        };
        set(s => ({ ledger: [tx, ...s.ledger].slice(0, 50) }));
      },
    }),
    { name: "isle-fragments-ledger", version: 2 }
  )
);
