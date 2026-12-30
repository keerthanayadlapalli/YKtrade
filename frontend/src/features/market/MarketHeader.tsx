import { LiveDot } from "@/components/LiveDot.tsx";
import { Tooltip } from "@/components/ui/tooltip.tsx";
import { Unavailable } from "@/components/Unavailable.tsx";
import { useTicker24h } from "@/hooks/binance.ts";
import { useMarket, useMarkPrice } from "@/hooks/queries.ts";
import { fmtCompact, fmtPct, fmtPrice, priceDecimals } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { useTerminalStore } from "@/stores/terminal.ts";
import { MarketSelector } from "./MarketSelector.tsx";
import { useEffect, useRef, useState } from "react";

export function MarketHeader() {
  const symbol = useTerminalStore((s) => s.market);
  const market = useMarket(symbol);
  const { price, isLoading } = useMarkPrice(symbol);
  const { data: t, isError: tickerError } = useTicker24h(symbol);
  const d = priceDecimals(symbol);
  const flash = useFlash(price);

  return (
    <div className="flex min-h-12 flex-wrap items-center gap-x-6 gap-y-1 border-b border-line bg-panel px-2 py-1.5">
      <MarketSelector />

      <div className="flex items-center gap-2">
        {price === null ? (
          <Tooltip content="The backend has no fresh mark price from Binance right now. Orders are refused until it's back.">
            <span className="flex cursor-help items-center gap-2 text-sm text-muted">
              <LiveDot live={false} />{isLoading ? "Connecting…" : "No live price"}
            </span>
          </Tooltip>
        ) : (
          <span className={cn("num rounded-sm px-1 text-lg font-semibold", flash === "up" && "animate-flash-up text-up", flash === "down" && "animate-flash-down text-down", !flash && "text-fg")}>
            {fmtPrice(price, d)}
          </span>
        )}
      </div>

      <dl className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <Stat label="Mark price" hint="From our backend (Binance futures mark price), refreshed every second.">
          <span className="flex items-center gap-1.5"><LiveDot live={price !== null} />{price === null ? "—" : fmtPrice(price, d)}</span>
        </Stat>
        <Stat label="24h change" hint="Binance futures 24h ticker.">
          {t ? (
            <span className={t.priceChange >= 0 ? "text-up" : "text-down"}>
              {t.priceChange >= 0 ? "+" : ""}{fmtPrice(t.priceChange, d)} {fmtPct(t.priceChangePercent)}
            </span>
          ) : tickerError ? "Unavailable" : "—"}
        </Stat>
        <Stat label="24h high" hint="Binance futures 24h ticker." className="max-md:hidden">{t ? fmtPrice(t.highPrice, d) : "—"}</Stat>
        <Stat label="24h low" hint="Binance futures 24h ticker." className="max-md:hidden">{t ? fmtPrice(t.lowPrice, d) : "—"}</Stat>
        <Stat label="24h volume (USDT)" hint="Binance futures 24h quote volume, not YKtrade volume." className="max-lg:hidden">
          {t ? fmtCompact(t.quoteVolume) : "—"}
        </Stat>
        <Stat label="Max leverage" className="max-sm:hidden">{market ? `${market.maxLeverage}×` : "—"}</Stat>
        <div className="flex flex-col max-lg:hidden">
          <dt className="text-[10px] text-muted">Funding</dt>
          <dd><Unavailable reason="Funding payments aren't implemented in the backend yet." /></dd>
        </div>
      </dl>
    </div>
  );
}

function Stat({ label, hint, className, children }: { label: string; hint?: string; className?: string; children: React.ReactNode }) {
  const body = (
    <div className={cn("flex flex-col", hint && "cursor-help", className)}>
      <dt className="text-[10px] text-muted">{label}</dt>
      <dd className="num text-xs text-fg">{children}</dd>
    </div>
  );
  return hint ? <Tooltip content={hint}>{body}</Tooltip> : body;
}

/** Briefly colours the price green/red when it ticks up/down. */
function useFlash(value: number | null) {
  const prev = useRef<number | null>(null);
  const [flash, setFlash] = useState<"up" | "down" | null>(null);
  useEffect(() => {
    if (value !== null && prev.current !== null && value !== prev.current) {
      setFlash(value > prev.current ? "up" : "down");
      const id = setTimeout(() => setFlash(null), 600);
      prev.current = value;
      return () => clearTimeout(id);
    }
    prev.current = value;
  }, [value]);
  return flash;
}
