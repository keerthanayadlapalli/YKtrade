import { useState, type FormEvent } from "react";
import { api } from "./api.ts";
import type { Balance } from "./types.ts";

type Props = { balance: Balance | null; onDeposited: () => void };

// GET /balance + POST /deposit (the fake faucet).
export default function AccountPanel({ balance, onDeposited }: Props) {
  const [amount, setAmount] = useState("1000");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function deposit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/deposit", "POST", { amount: Number(amount) });
      onDeposited();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h2 className="panel-title">Account</h2>
      {balance === null ? (
        <p className="hint small">Loading…</p>
      ) : (
        <div className="balance-grid">
          <div><span className="muted">Free</span><strong>{money(balance.balance)}</strong></div>
          <div><span className="muted">Locked</span><strong>{money(balance.locked)}</strong></div>
        </div>
      )}
      <form className="deposit" onSubmit={deposit}>
        <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" aria-label="Deposit amount" />
        <button className="button secondary small" disabled={busy}>{busy ? "…" : "Deposit"}</button>
      </form>
      {error && <p className="message error">{error}</p>}
      <p className="hint small">Locked = margin held by your open orders and positions.</p>
    </div>
  );
}

export function money(n: number): string {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
