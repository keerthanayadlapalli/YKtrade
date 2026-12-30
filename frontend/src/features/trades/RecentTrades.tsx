import { ArrowDown, ArrowUp, History } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/EmptyState.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tooltip } from "@/components/ui/tooltip.tsx";
import { useTrades } from "@/hooks/queries.ts";
import { fmtPrice, fmtQty, fmtTime, priceDecimals, splitSymbol } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { useTerminalStore } from "@/stores/terminal.ts";

/**
 * GET /trades/:symbol (newest 20). The backend doesn't record which side
 * was the buyer, so colour shows only the tick: up or down vs the trade before.
 */
export function RecentTrades() {
  const symbol = useTerminalStore((s) => s.market);
  const { data: trades, isLoading, error } = useTrades(symbol);
  const d = priceDecimals(symbol);
  const { base, quote } = splitSymbol(symbol);

  return (
    <div className="flex min-h-0 flex-1 flex-col text-[11px]">
      <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] text-muted">
        <Tooltip content="Colour = price tick vs the previous trade, not buyer/seller (the backend doesn't record the aggressor side).">
          <span className="w-fit cursor-help underline decoration-dotted underline-offset-2">Price ({quote})</span>
        </Tooltip>
        <span className="text-right">Size ({base})</span>
        <span className="text-right">Time</span>
      </div>
      {isLoading && (
        <div className="flex flex-col gap-1.5 p-3">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-3" />)}</div>
      )}
      {error && !trades && <ErrorState message={error.message} />}
      {trades?.length === 0 && <EmptyState icon={History} title="No trades yet" hint="Trades appear here when orders match in this market." />}
      {trades && trades.length > 0 && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {trades.map((t, i) => {
            const older = trades[i + 1];
            const tick = !older ? 0 : Math.sign(t.price - older.price);
            return (
              <div key={t.id} className="num grid h-[19px] grid-cols-3 items-center px-3 hover:bg-hover">
                <span className={cn("flex items-center gap-0.5", tick > 0 ? "text-up" : tick < 0 ? "text-down" : "text-fg-dim")}>
                  {fmtPrice(t.price, d)}
                  {tick > 0 && <ArrowUp className="size-2.5" />}
                  {tick < 0 && <ArrowDown className="size-2.5" />}
                </span>
                <span className="text-right text-fg-dim">{fmtQty(t.qty)}</span>
                <span className="text-right text-muted">{fmtTime(t.createdAt)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
