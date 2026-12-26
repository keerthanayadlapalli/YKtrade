import type { Book, PriceLevel } from "./types.ts";

type Props = { book: Book | null; onPickPrice: (price: number) => void };

const ROWS = 8;

// Shows GET /orderbook/:symbol like an exchange does:
// sellers (asks) on top, cheapest at the bottom next to the spread,
// buyers (bids) below, highest at the top next to the spread.
export default function OrderBookPanel({ book, onPickPrice }: Props) {
  if (!book) return <div className="panel"><p className="hint">Loading order book…</p></div>;

  const asks = book.asks.slice(0, ROWS).reverse();
  const bids = book.bids.slice(0, ROWS);
  const biggest = Math.max(1e-9, ...asks.map((l) => l.qty), ...bids.map((l) => l.qty));
  const crossed = book.spread !== null && book.spread <= 0;

  return (
    <div className="panel">
      <h2 className="panel-title">Order book</h2>
      <div className="book-head"><span>Price (USDT)</span><span>Qty</span></div>

      <div className="book-side">
        {asks.length === 0 && <p className="hint small">No sellers</p>}
        {asks.map((level) => (
          <Row key={`a${level.price}`} level={level} side="sell" biggest={biggest} onPick={onPickPrice} />
        ))}
      </div>

      <div className={crossed ? "spread crossed" : "spread"}>
        {book.spread === null ? (
          <span>Spread: —</span>
        ) : (
          <span>
            Spread: {format(book.spread)}
            {crossed && " · crossed! these should trade (Day 9)"}
          </span>
        )}
      </div>

      <div className="book-side">
        {bids.map((level) => (
          <Row key={`b${level.price}`} level={level} side="buy" biggest={biggest} onPick={onPickPrice} />
        ))}
        {bids.length === 0 && <p className="hint small">No buyers</p>}
      </div>
    </div>
  );
}

function Row({ level, side, biggest, onPick }: { level: PriceLevel; side: "buy" | "sell"; biggest: number; onPick: (p: number) => void }) {
  const width = `${(level.qty / biggest) * 100}%`;
  return (
    <button type="button" className={`book-row ${side}`} onClick={() => onPick(level.price)} title="Use this price">
      <span className="depth-bar" style={{ width }} />
      <span className="price">{format(level.price)}</span>
      <span className="qty">{level.qty}</span>
    </button>
  );
}

function format(n: number): string {
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}
