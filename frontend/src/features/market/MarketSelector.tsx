import { ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu.tsx";
import { useMarkPrice, useMarkets } from "@/hooks/queries.ts";
import { useTicker24h } from "@/hooks/binance.ts";
import { fmtPct, fmtPrice, priceDecimals, splitSymbol } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { useTerminalStore } from "@/stores/terminal.ts";
import type { Market } from "@/types/api.ts";

export function MarketSelector() {
  const market = useTerminalStore((s) => s.market);
  const setMarket = useTerminalStore((s) => s.setMarket);
  const { data: markets } = useMarkets();
  const { base, quote } = splitSymbol(market);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 outline-none hover:bg-hover data-[state=open]:bg-hover">
        <CoinMark symbol={base} />
        <span className="text-sm font-semibold tracking-tight">{base}<span className="text-muted">/{quote}</span></span>
        <span className="rounded-sm bg-raised px-1 py-px text-[10px] font-medium text-muted">PERP</span>
        <ChevronDown className="size-3.5 text-muted transition-transform group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel className="grid grid-cols-[1fr_auto_auto] gap-3">
          <span>Market</span><span className="text-right">Mark</span><span className="w-14 text-right">24h</span>
        </DropdownMenuLabel>
        {(markets ?? []).map((m) => (
          <MarketRow key={m.symbol} market={m} active={m.symbol === market} onSelect={() => setMarket(m.symbol)} />
        ))}
        {!markets && <p className="px-2 py-3 text-xs text-muted">Loading markets…</p>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MarketRow({ market, active, onSelect }: { market: Market; active: boolean; onSelect: () => void }) {
  const { price } = useMarkPrice(market.symbol);
  const { data: t } = useTicker24h(market.symbol);
  const { base } = splitSymbol(market.symbol);
  return (
    <DropdownMenuItem onSelect={onSelect} className={cn("grid grid-cols-[1fr_auto_auto] gap-3", active && "bg-raised")}>
      <span className="flex items-center gap-2">
        <CoinMark symbol={base} small />
        <span className="font-medium text-fg">{base}</span>
        <span className="text-[10px] text-muted">{market.maxLeverage}×</span>
      </span>
      <span className="num text-right text-fg">{price === null ? "—" : fmtPrice(price, priceDecimals(market.symbol))}</span>
      <span className={cn("num w-14 text-right", t && (t.priceChangePercent >= 0 ? "text-up" : "text-down"))}>
        {t ? fmtPct(t.priceChangePercent) : "—"}
      </span>
    </DropdownMenuItem>
  );
}

/** Simple monogram coin badge (original, not a brand logo). */
export function CoinMark({ symbol, small }: { symbol: string; small?: boolean }) {
  const hue = symbol === "BTC" ? "bg-[#c8862a]" : symbol === "ETH" ? "bg-[#5865c8]" : "bg-raised";
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full font-bold text-white", hue, small ? "size-4 text-[8px]" : "size-5 text-[9px]")}>
      {symbol.slice(0, 1)}
    </span>
  );
}
