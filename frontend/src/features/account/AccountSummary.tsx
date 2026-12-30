import { Plus } from "lucide-react";
import { Pnl } from "@/components/Pnl.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tooltip } from "@/components/ui/tooltip.tsx";
import { Unavailable } from "@/components/Unavailable.tsx";
import { useBalance, usePositions } from "@/hooks/queries.ts";
import { fmtUsd } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { DepositDialog } from "./DepositDialog.tsx";

/**
 * Balances as the backend defines them: `balance` is already free money
 * (margin moves out of it into `locked`), so total = balance + locked.
 */
export function AccountSummary() {
  const { data: b, isLoading } = useBalance();
  const { data: positions } = usePositions();
  const upnl = positions?.reduce((s, p) => s + p.unrealizedPnl, 0) ?? 0;
  const total = b ? b.balance + b.locked : 0;
  const equity = total + upnl;

  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="flex items-end justify-between">
        <div>
          <Tooltip content="Total balance + unrealized PnL of your open positions.">
            <p className="w-fit cursor-help text-[11px] text-muted underline decoration-dotted decoration-faint underline-offset-2">Equity</p>
          </Tooltip>
          {isLoading ? <Skeleton className="mt-1 h-5 w-28" /> : <p className="num text-lg font-semibold text-fg">{b ? fmtUsd(equity) : "—"} <span className="text-xs font-normal text-muted">USDT</span></p>}
        </div>
        <DepositDialog>
          <Button size="sm" variant="secondary"><Plus />Demo funds</Button>
        </DepositDialog>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line text-[11px]">
        <Cell k="Total balance" v={b ? fmtUsd(total) : "—"} hint="Available + locked." />
        <Cell k="Available" v={b ? fmtUsd(b.balance) : "—"} hint="Free to use as margin for new orders." />
        <Cell k="Locked" v={b ? fmtUsd(b.locked) : "—"} hint="Margin held by your open orders and open positions." />
        <div className="bg-panel px-2.5 py-2">
          <dt className="text-muted">Unrealized PnL</dt>
          <dd className="mt-0.5 text-xs"><Pnl value={upnl} /></dd>
        </div>
        <div className={cn("col-span-2 flex items-center justify-between bg-panel px-2.5 py-2")}>
          <dt className="text-muted">Realized PnL</dt>
          <dd><Unavailable label="Not tracked" reason="Realized profit and loss is added straight to your balance; the backend doesn't keep a separate history of it yet." /></dd>
        </div>
      </dl>
    </div>
  );
}

function Cell({ k, v, hint }: { k: string; v: string; hint: string }) {
  return (
    <div className="bg-panel px-2.5 py-2">
      <Tooltip content={hint}>
        <dt className="w-fit cursor-help text-muted">{k}</dt>
      </Tooltip>
      <dd className="num mt-0.5 text-xs text-fg">{v}</dd>
    </div>
  );
}
