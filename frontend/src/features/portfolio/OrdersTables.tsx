import { ClipboardList, History, X } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, ErrorState } from "@/components/EmptyState.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useCancelOrder } from "@/hooks/queries.ts";
import { fmtDateTime, fmtPrice, fmtQty, fmtUsd, priceDecimals } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import type { Order } from "@/types/api.ts";
import { TableSkeleton } from "./PositionsTable.tsx";
import { Table, Td, Th } from "./Table.tsx";

type Props = { orders: Order[] | undefined; isLoading: boolean; error: Error | null };

/** Orders still waiting in the book (fully or partly unfilled). */
export function OpenOrdersTable({ orders, isLoading, error }: Props) {
  const cancel = useCancelOrder();
  if (isLoading) return <TableSkeleton />;
  if (error && !orders) return <ErrorState message={error.message} />;
  const open = orders?.filter((o) => o.status === "open") ?? [];
  if (!open.length) return <EmptyState icon={ClipboardList} title="No open orders" hint="Limit orders that haven't fully filled wait here. You can cancel them at any time." />;

  function onCancel(o: Order) {
    cancel.mutate({ id: o.id, market: o.marketSymbol }, {
      onSuccess: () => toast.success("Order cancelled", { description: "Margin for the unfilled part is back in your available balance." }),
      onError: (err) => toast.error("Couldn't cancel", { description: err.message }),
    });
  }

  return (
    <Table>
      <thead>
        <tr>
          <Th>Time</Th><Th>Market</Th><Th>Side</Th><Th right>Price</Th><Th right>Filled / Size</Th>
          <Th right>Leverage</Th><Th right>Margin locked</Th><Th right className="pr-2" />
        </tr>
      </thead>
      <tbody>
        {open.map((o) => {
          const d = priceDecimals(o.marketSymbol);
          const remaining = o.qty - o.filledQty;
          const pct = (o.filledQty / o.qty) * 100;
          const busy = cancel.isPending && cancel.variables?.id === o.id;
          return (
            <tr key={o.id} className="hover:bg-hover/50">
              <Td className="num text-muted">{fmtDateTime(o.createdAt)}</Td>
              <Td className="font-medium">{o.marketSymbol}</Td>
              <Td><SideText side={o.side} /></Td>
              <Td right className="num">{fmtPrice(o.price, d)}</Td>
              <Td right className="num">
                <span className="inline-flex items-center gap-2">
                  <span className="h-1 w-10 overflow-hidden rounded-full bg-line-strong"><span className="block h-full bg-accent" style={{ width: `${pct}%` }} /></span>
                  {fmtQty(o.filledQty)} / {fmtQty(o.qty)}
                </span>
              </Td>
              <Td right className="num">{o.leverage}×</Td>
              <Td right className="num">{fmtUsd((o.price * remaining) / o.leverage)}</Td>
              <Td right className="pr-2">
                <Button variant="outline" size="xs" onClick={() => onCancel(o)} disabled={busy}>
                  <X />{busy ? "Cancelling…" : "Cancel"}
                </Button>
              </Td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

/** Filled and cancelled orders, plus open ones that have partly filled. */
export function OrderHistoryTable({ orders, isLoading, error }: Props) {
  if (isLoading) return <TableSkeleton />;
  if (error && !orders) return <ErrorState message={error.message} />;
  if (!orders?.length) return <EmptyState icon={History} title="No orders yet" hint="Every order you place shows up here with its final status." />;

  return (
    <Table>
      <thead>
        <tr>
          <Th>Time</Th><Th>Market</Th><Th>Side</Th><Th right>Price</Th><Th right>Filled / Size</Th><Th right>Leverage</Th><Th>Status</Th>
        </tr>
      </thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id} className="hover:bg-hover/50">
            <Td className="num text-muted">{fmtDateTime(o.createdAt)}</Td>
            <Td className="font-medium">{o.marketSymbol}</Td>
            <Td><SideText side={o.side} /></Td>
            <Td right className="num">{fmtPrice(o.price, priceDecimals(o.marketSymbol))}</Td>
            <Td right className="num">{fmtQty(o.filledQty)} / {fmtQty(o.qty)}</Td>
            <Td right className="num">{o.leverage}×</Td>
            <Td><StatusBadge o={o} /></Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function SideText({ side }: { side: Order["side"] }) {
  return <span className={cn("text-[11px] font-semibold uppercase", side === "buy" ? "text-up" : "text-down")}>{side}</span>;
}

function StatusBadge({ o }: { o: Order }) {
  if (o.status === "filled") return <Badge tone="up">Filled</Badge>;
  if (o.status === "cancelled") return <Badge>{o.filledQty > 0 ? "Partly filled · cancelled" : "Cancelled"}</Badge>;
  return o.filledQty > 0 ? <Badge tone="accent">Partly filled</Badge> : <Badge tone="warn">Open</Badge>;
}
