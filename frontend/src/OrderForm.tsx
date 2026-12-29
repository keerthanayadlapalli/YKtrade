import { useState, type FormEvent } from "react";
import { api } from "./api.ts";
import type { Fill, Side } from "./types.ts";

type Props = {
  market: string;
  maxLeverage: number;
  markPrice: number | null;
  price: string;
  onPriceChange: (price: string) => void;
  onPlaced: () => void;
};

// POST /orders with a limit price and leverage.
export default function OrderForm({ market, maxLeverage, markPrice, price, onPriceChange, onPlaced }: Props) {
  const [side, setSide] = useState<Side>("buy");
  const [qty, setQty] = useState("");
  const [leverage, setLeverage] = useState("5");
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setResult("");
    setBusy(true);
    try {
      const placed = await api<{ fills: Fill[]; qty: number; filledQty: number }>("/orders", "POST", {
        market, side, qty: Number(qty), price: Number(price), leverage: Number(leverage),
      });
      setResult(describe(placed.fills, placed.qty, placed.filledQty));
      setQty("");
      onPlaced();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const p = Number(price);
  const q = Number(qty);
  const lev = Number(leverage);
  const valid = p > 0 && q > 0 && lev >= 1;

  return (
    <form className="panel form" onSubmit={submit}>
      <h2 className="panel-title">Place order</h2>
      <div className="side-toggle">
        <button type="button" className={side === "buy" ? "buy active" : "buy"} onClick={() => setSide("buy")}>Buy / Long</button>
        <button type="button" className={side === "sell" ? "sell active" : "sell"} onClick={() => setSide("sell")}>Sell / Short</button>
      </div>
      <label>
        <span className="row">
          Price (USDT)
          {markPrice !== null && (
            <button type="button" className="link small-link" onClick={() => onPriceChange(markPrice.toFixed(2))}>
              Use mark price
            </button>
          )}
        </span>
        <input value={price} onChange={(e) => onPriceChange(e.target.value)} inputMode="decimal" placeholder={markPrice?.toFixed(2) ?? "50000"} required />
      </label>
      {markPrice !== null && (
        <p className="band">Allowed: {(markPrice * 0.9).toFixed(2)} – {(markPrice * 1.1).toFixed(2)} (within 10% of mark)</p>
      )}
      <div className="form-row">
        <label>
          Qty
          <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" placeholder="0.01" required />
        </label>
        <label>
          Leverage (1–{maxLeverage}×)
          <input value={leverage} onChange={(e) => setLeverage(e.target.value)} inputMode="numeric" required />
        </label>
      </div>
      {valid && (
        <p className="hint small">
          Size: {(p * q).toLocaleString()} USDT · Margin to lock: <strong>{(p * q / lev).toLocaleString(undefined, { maximumFractionDigits: 2 })} USDT</strong>
        </p>
      )}
      {error && <p className="message error">{error}</p>}
      {result && <p className="message notice">{result}</p>}
      <button className={`button ${side === "buy" ? "buy-btn" : "sell-btn"}`} disabled={busy}>
        {busy ? "Placing…" : `${side === "buy" ? "Buy" : "Sell"} ${market.replace("USDT", "")}`}
      </button>
      <p className="hint small">Tip: click a price in the book to copy it here.</p>
    </form>
  );
}

// e.g. "Traded 1 @ 100, 1 @ 101. 1 left waiting in the book."
function describe(fills: Fill[], qty: number, filledQty: number): string {
  const left = +(qty - filledQty).toFixed(8);
  if (fills.length === 0) return `No match yet: your order is waiting in the book.`;
  const traded = fills.map((f) => `${f.qty} @ ${f.price.toLocaleString()}`).join(", ");
  return left > 0 ? `Traded ${traded}. ${left} left waiting in the book.` : `Traded ${traded}. Fully filled.`;
}
