import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog.tsx";
import { fmtPrice, fmtQty, fmtUsd, priceDecimals, splitSymbol } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import type { PlaceOrderInput } from "@/types/api.ts";

export function ConfirmOrderDialog({ order, mark, pending, onConfirm, onClose }: {
  order: PlaceOrderInput | null; mark: number | null; pending: boolean; onConfirm: () => void; onClose: () => void;
}) {
  if (!order) return null;
  const { base } = splitSymbol(order.market);
  const d = priceDecimals(order.market);
  const value = order.price * order.qty;
  const margin = value / order.leverage;
  const buy = order.side === "buy";
  // A limit order crosses the book only if the price reaches the other side; we can't know fills in advance.
  const vsMark = mark ? ((order.price - mark) / mark) * 100 : null;

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent>
        <DialogTitle className="flex items-center gap-2">
          <span className={cn("rounded-sm px-1.5 py-0.5 text-[11px] font-semibold uppercase", buy ? "bg-up-dim text-up" : "bg-down-dim text-down")}>
            {buy ? "Buy / Long" : "Sell / Short"}
          </span>
          {order.market} · Limit
        </DialogTitle>
        <DialogDescription>
          Your order may fill immediately, partly, or wait in the book until someone matches it.
        </DialogDescription>

        <dl className="mt-4 divide-y divide-line rounded-md border border-line text-xs">
          <Row k="Limit price" v={`${fmtPrice(order.price, d)} USDT`} />
          {vsMark !== null && <Row k="vs mark price" v={`${vsMark >= 0 ? "+" : ""}${vsMark.toFixed(2)}%`} />}
          <Row k="Size" v={`${fmtQty(order.qty)} ${base}`} />
          <Row k="Order value" v={`${fmtUsd(value)} USDT`} />
          <Row k="Leverage" v={`${order.leverage}×`} />
          <Row k="Margin to lock" v={`${fmtUsd(margin)} USDT`} strong />
          <Row k="Fees" v="None (not charged yet)" />
        </dl>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button variant="secondary" size="lg" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button variant={buy ? "buy" : "sell"} size="lg" onClick={onConfirm} disabled={pending} autoFocus>
            {pending ? "Placing…" : `Confirm ${buy ? "buy" : "sell"}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between px-3 py-2">
      <dt className="text-muted">{k}</dt>
      <dd className={cn("num", strong ? "font-semibold text-fg" : "text-fg-dim")}>{v}</dd>
    </div>
  );
}
