import { BookOpen } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/EmptyState.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tooltip } from "@/components/ui/tooltip.tsx";
import { useMarkPrice, useOrderBook } from "@/hooks/queries.ts";
import { fmtPrice, fmtQty, priceDecimals, splitSymbol } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { useTerminalStore } from "@/stores/terminal.ts";
import type { PriceLevel } from "@/types/api.ts";

const ROWS = 12;

/**
 * GET /orderbook/:symbol, laid out like an exchange:
 * asks on top (best ask next to the spread), bids below (best bid next to the spread).
 * Bars show cumulative size from the spread outwards.
 */
export function OrderBook({ rows = ROWS }: { rows?: number }) {
  const symbol = useTerminalStore((s) => s.market);
  const pickPrice = useTerminalStore((s) => s.pickPrice);
  const { data: book, isLoading, error } = useOrderBook(symbol);
  const { price: mark } = useMarkPrice(symbol);
  const d = priceDecimals(symbol);
  const { base, quote } = splitSymbol(symbol);

  if (isLoading) return <BookSkeleton rows={rows} />;
  if (error && !book) return <ErrorState message={error.message} />;
  if (!book) return null;

  const asks = withTotals(book.asks.slice(0, rows));
  const bids = withTotals(book.bids.slice(0, rows));
  const max = Math.max(1e-9, asks.at(-1)?.total ?? 0, bids.at(-1)?.total ?? 0);
  const empty = asks.length === 0 && bids.length === 0;
  const crossed = book.spread !== null && book.spread <= 0;
  const spreadPct = book.spread !== null && book.bestAsk ? (book.spread / book.bestAsk) * 100 : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col text-[11px]">
      <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] text-muted">
        <span>Price ({quote})</span>
        <span className="text-right">Size ({base})</span>
        <span className="text-right">Total ({base})</span>
      </div>

      {empty ? (
        <EmptyState icon={BookOpen} title="The book is empty" hint="No resting orders in this market yet. Place a limit order to become the first maker." />
      ) : (
        <>
          <div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden">
            {[...asks].reverse().map((l, i) => (
              <Row key={`a${l.price}`} level={l} side="ask" max={max} d={d} best={i === asks.length - 1} onPick={pickPrice} />
            ))}
            {asks.length === 0 && <p className="px-3 py-2 text-muted">No asks</p>}
          </div>

          <div className="flex items-center justify-between border-y border-line bg-canvas/40 px-3 py-1.5">
            <Tooltip content="Mark price from Binance via our backend. The spread is best ask − best bid in our own book.">
              <span className="num cursor-help text-sm font-semibold text-fg">{mark === null ? "—" : fmtPrice(mark, d)}</span>
            </Tooltip>
            <span className={cn("num text-[10px]", crossed ? "text-warn" : "text-muted")}>
              {book.spread === null ? "Spread —" : `Spread ${fmtPrice(book.spread, d)}${spreadPct !== null ? ` (${spreadPct.toFixed(3)}%)` : ""}`}
            </span>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {bids.map((l, i) => (
              <Row key={`b${l.price}`} level={l} side="bid" max={max} d={d} best={i === 0} onPick={pickPrice} />
            ))}
            {bids.length === 0 && <p className="px-3 py-2 text-muted">No bids</p>}
          </div>
        </>
      )}
    </div>
  );
}

type Level = PriceLevel & { total: number };

function withTotals(levels: PriceLevel[]): Level[] {
  let total = 0;
  return levels.map((l) => ({ ...l, total: (total += l.qty) }));
}

function Row({ level, side, max, d, best, onPick }: {
  level: Level; side: "ask" | "bid"; max: number; d: number; best: boolean; onPick: (p: number) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onPick(level.price)}
      title="Click to use this price"
      className={cn("num relative grid h-[19px] shrink-0 cursor-pointer grid-cols-3 items-center px-3 text-left hover:bg-hover", best && "font-semibold")}
    >
      <span
        className={cn("absolute inset-y-px right-0 transition-[width] duration-300", side === "ask" ? "bg-down-dim" : "bg-up-dim")}
        style={{ width: `${(level.total / max) * 100}%` }}
      />
      <span className={cn("relative", side === "ask" ? "text-down" : "text-up")}>{fmtPrice(level.price, d)}</span>
      <span className="relative text-right text-fg-dim">{fmtQty(level.qty)}</span>
      <span className="relative text-right text-muted">{fmtQty(level.total)}</span>
    </button>
  );
}

function BookSkeleton({ rows }: { rows: number }) {
  return (
    <div className="flex flex-col gap-1.5 p-3">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-3" style={{ width: `${55 + ((i * 29) % 45)}%`, marginLeft: "auto" }} />)}
    </div>
  );
}
