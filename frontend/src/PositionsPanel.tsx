import { money } from "./AccountPanel.tsx";
import type { Position } from "./types.ts";

// GET /positions: valued at the live mark price from Binance.
export default function PositionsPanel({ positions }: { positions: Position[] | null }) {
  return (
    <div className="panel">
      <h2 className="panel-title">My positions</h2>
      {positions === null && <p className="hint">Loading…</p>}
      {positions?.length === 0 && <p className="hint">No open positions. Positions appear when your orders fill.</p>}
      {positions && positions.length > 0 && (
        <table className="orders">
          <thead>
            <tr>
              <th>Market</th><th>Side</th><th className="num">Qty</th><th className="num">Entry</th>
              <th className="num">Mark</th><th className="num">Margin</th><th className="num">Unrealized PnL</th>
            </tr>
          </thead>
          <tbody>
            {positions.map((p) => {
              const pct = (p.unrealizedPnl / p.margin) * 100;
              return (
                <tr key={p.market}>
                  <td>{p.market}</td>
                  <td className={p.side === "long" ? "buy" : "sell"}>{p.side}</td>
                  <td className="num">{+p.qty.toFixed(8)}</td>
                  <td className="num">{money(p.entryPrice)}</td>
                  <td className="num">{money(p.markPrice)}</td>
                  <td className="num">{money(p.margin)}</td>
                  <td className={`num ${p.unrealizedPnl > 0 ? "buy" : p.unrealizedPnl < 0 ? "sell" : ""}`}>
                    {p.unrealizedPnl > 0 ? "+" : ""}{money(p.unrealizedPnl)} ({pct.toFixed(1)}%)
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
