import { useState, type FormEvent } from "react";
import { api } from "./api.ts";
import type { Side } from "./types.ts";

type Props = {
  market: string;
  price: string;
  onPriceChange: (price: string) => void;
  onPlaced: () => void;
};

// POST /orders with a limit price.
export default function OrderForm({ market, price, onPriceChange, onPlaced }: Props) {
  const [side, setSide] = useState<Side>("buy");
  const [qty, setQty] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/orders", "POST", { market, side, qty: Number(qty), price: Number(price) });
      setQty("");
      onPlaced();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel form" onSubmit={submit}>
      <h2 className="panel-title">Place order</h2>
      <div className="side-toggle">
        <button type="button" className={side === "buy" ? "buy active" : "buy"} onClick={() => setSide("buy")}>Buy</button>
        <button type="button" className={side === "sell" ? "sell active" : "sell"} onClick={() => setSide("sell")}>Sell</button>
      </div>
      <label>
        Price (USDT)
        <input value={price} onChange={(e) => onPriceChange(e.target.value)} inputMode="decimal" placeholder="50000" required />
      </label>
      <label>
        Qty
        <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" placeholder="0.5" required />
      </label>
      {price && qty && Number(price) > 0 && Number(qty) > 0 && (
        <p className="hint small">Total: {(Number(price) * Number(qty)).toLocaleString()} USDT</p>
      )}
      {error && <p className="message error">{error}</p>}
      <button className={`button ${side === "buy" ? "buy-btn" : "sell-btn"}`} disabled={busy}>
        {busy ? "Placing…" : `${side === "buy" ? "Buy" : "Sell"} ${market.replace("USDT", "")}`}
      </button>
      <p className="hint small">Tip: click a price in the book to copy it here.</p>
    </form>
  );
}
