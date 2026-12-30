import { Layers } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/EmptyState.tsx";
import { Pnl, pnlTone } from "@/components/Pnl.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tooltip } from "@/components/ui/tooltip.tsx";
import { Unavailable } from "@/components/Unavailable.tsx";
import { useMarkPrice, usePositions } from "@/hooks/queries.ts";
import { fmtPct, fmtPrice, fmtQty, fmtUsd, priceDecimals, splitSymbol } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { useTerminalStore } from "@/stores/terminal.ts";
import type { Position } from "@/types/api.ts";
import { Table, Td, Th } from "./Table.tsx";

export function PositionsTable() {
  const { data, isLoading, error } = usePositions();

  if (isLoading) return <TableSkeleton />;
  if (error && !data) return <ErrorState message={error.message} />;
  if (!data?.length) return <EmptyState icon={Layers} title="No open positions" hint="A position opens when one of your orders fills. Orders still waiting in the book are under Open orders." />;

  return (
    <Table>
      <thead>
        <tr>
          <Th>Market</Th><Th>Side</Th><Th right>Size</Th><Th right>Entry price</Th><Th right>Mark price</Th>
          <Th right>Liq. price</Th><Th right>Margin</Th><Th right>Unrealized PnL (ROE)</Th>
        </tr>
      </thead>
      <tbody>{data.map((p) => <PositionRow key={p.market} p={p} />)}</tbody>
    </Table>
  );
}

function PositionRow({ p }: { p: Position }) {
  const setMarket = useTerminalStore((s) => s.setMarket);
  // The backend values positions at entry price when it has no live mark.
  // Check the live price so that case isn't shown as a real 0 PnL.
  const { isLive } = useMarkPrice(p.market);
  const d = priceDecimals(p.market);
  const { base } = splitSymbol(p.market);
  const roe = p.margin > 0 ? (p.unrealizedPnl / p.margin) * 100 : 0;
  const long = p.side === "long";

  return (
    <tr className="hover:bg-hover/50">
      <Td>
        <button onClick={() => setMarket(p.market)} className="flex cursor-pointer items-center gap-2 hover:text-accent">
          <span className={cn("h-4 w-0.5 rounded-full", long ? "bg-up" : "bg-down")} />
          <span className="font-medium">{p.market}</span>
        </button>
      </Td>
      <Td><span className={cn("text-[11px] font-semibold uppercase", long ? "text-up" : "text-down")}>{p.side}</span></Td>
      <Td right className="num">{fmtQty(p.qty)} <span className="text-muted">{base}</span></Td>
      <Td right className="num">{fmtPrice(p.entryPrice, d)}</Td>
      <Td right className="num">{isLive ? fmtPrice(p.markPrice, d) : <span className="text-muted">No live price</span>}</Td>
      <Td right className="num">
        {p.liquidationPrice !== undefined
          ? <span className="text-warn">{fmtPrice(p.liquidationPrice, d)}</span>
          : <Unavailable reason="Liquidation is being built in the backend (Day 13)." />}
      </Td>
      <Td right className="num">{fmtUsd(p.margin)}</Td>
      <Td right>
        {isLive ? (
          <span className="flex items-center justify-end gap-1.5">
            <Pnl value={p.unrealizedPnl} />
            <span className={cn("num text-[11px]", pnlTone(roe))}>({fmtPct(roe)})</span>
          </span>
        ) : (
          <Tooltip content="No live mark price right now, so unrealized PnL can't be valued.">
            <span className="cursor-help text-muted">—</span>
          </Tooltip>
        )}
      </Td>
    </tr>
  );
}

export function TableSkeleton() {
  return (
    <div className="flex flex-col gap-2 p-3">
      {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-5" />)}
    </div>
  );
}
