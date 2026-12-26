import type { Trade } from "./types.ts";

// GET /trades/:symbol: the newest trades first.
export default function TradesPanel({ trades }: { trades: Trade[] | null }) {
  return (
    <div className="panel">
      <h2 className="panel-title">Recent trades</h2>
      {trades === null && <p className="hint small">Loading…</p>}
      {trades?.length === 0 && <p className="hint small">No trades yet.</p>}
      {trades && trades.length > 0 && (
        <>
          <div className="book-head"><span>Price</span><span>Qty</span><span>Time</span></div>
          {trades.map((trade, i) => {
            const older = trades[i + 1];
            const direction = !older ? "" : trade.price > older.price ? "buy" : trade.price < older.price ? "sell" : "";
            return (
              <div key={trade.id} className="trade-row">
                <span className={`price ${direction}`}>{trade.price.toLocaleString()}</span>
                <span>{trade.qty}</span>
                <span className="muted">{new Date(trade.createdAt).toLocaleTimeString()}</span>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
