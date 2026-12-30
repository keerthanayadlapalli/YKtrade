import { useEffect, useRef, useState } from "react";
import {
  CandlestickSeries, ColorType, CrosshairMode, HistogramSeries, LineStyle, createChart,
  type IChartApi, type IPriceLine, type ISeriesApi, type UTCTimestamp,
} from "lightweight-charts";
import { Maximize2, Minus, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tooltip } from "@/components/ui/tooltip.tsx";
import { useCandles } from "@/hooks/binance.ts";
import { useMarkPrice } from "@/hooks/queries.ts";
import { subscribeCandles, TIMEFRAMES, type Candle, type Timeframe } from "@/lib/binance.ts";
import { fmtCompact, fmtPrice, priceDecimals } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { useTerminalStore } from "@/stores/terminal.ts";

const UP = "#1fbf80";
const DOWN = "#ef4560";

export function PriceChart() {
  const symbol = useTerminalStore((s) => s.market);
  const [tf, setTf] = useState<Timeframe>(() => (localStorage.getItem("yktrade_tf") as Timeframe) ?? "15m");
  const { data: candles, isLoading, isError } = useCandles(symbol, tf);
  const { price: mark } = useMarkPrice(symbol);

  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const candleSeries = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volumeSeries = useRef<ISeriesApi<"Histogram"> | null>(null);
  const markLine = useRef<IPriceLine | null>(null);
  const [hover, setHover] = useState<Candle | null>(null);
  const last = useRef<Candle | null>(null);

  // Create the chart once.
  useEffect(() => {
    if (!box.current) return;
    const c = createChart(box.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "#0f1114" },
        textColor: "#7c838f",
        fontSize: 11,
        fontFamily: "Inter, Segoe UI, system-ui, sans-serif",
        attributionLogo: false,
      },
      grid: { vertLines: { color: "#16191e" }, horzLines: { color: "#16191e" } },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "#535a66", width: 1, style: LineStyle.Dashed, labelBackgroundColor: "#2a2f37" },
        horzLine: { color: "#535a66", width: 1, style: LineStyle.Dashed, labelBackgroundColor: "#2a2f37" },
      },
      rightPriceScale: { borderColor: "#1e2228", scaleMargins: { top: 0.08, bottom: 0.22 } },
      timeScale: { borderColor: "#1e2228", timeVisible: true, secondsVisible: false, rightOffset: 6 },
    });
    const cs = c.addSeries(CandlestickSeries, {
      upColor: UP, downColor: DOWN, borderUpColor: UP, borderDownColor: DOWN, wickUpColor: UP, wickDownColor: DOWN,
      priceLineVisible: false,
    });
    const vs = c.addSeries(HistogramSeries, { priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
    c.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

    c.subscribeCrosshairMove((param) => {
      const d = param.seriesData.get(cs) as { open: number; high: number; low: number; close: number } | undefined;
      const v = param.seriesData.get(vs) as { value: number } | undefined;
      if (!d || param.time === undefined) return setHover(null);
      setHover({ time: param.time as number, open: d.open, high: d.high, low: d.low, close: d.close, volume: v?.value ?? 0 });
    });

    chart.current = c;
    candleSeries.current = cs;
    volumeSeries.current = vs;
    return () => {
      c.remove();
      chart.current = null;
      candleSeries.current = null;
      volumeSeries.current = null;
      markLine.current = null;
    };
  }, []);

  // Price precision per market.
  useEffect(() => {
    const d = priceDecimals(symbol);
    candleSeries.current?.applyOptions({ priceFormat: { type: "price", precision: d, minMove: 1 / 10 ** d } });
  }, [symbol]);

  // Load history, then stream live candles from Binance.
  useEffect(() => {
    const cs = candleSeries.current;
    const vs = volumeSeries.current;
    if (!cs || !vs || !candles) return;
    cs.setData(candles.map(toBar));
    vs.setData(candles.map(toVol));
    last.current = candles.at(-1) ?? null;
    chart.current?.timeScale().scrollToRealTime();

    const stop = subscribeCandles(symbol, tf, (c) => {
      if (last.current && c.time < last.current.time) return;
      cs.update(toBar(c));
      vs.update(toVol(c));
      last.current = c;
    });
    return stop;
  }, [candles, symbol, tf]);

  // Our backend's mark price as a dashed line.
  useEffect(() => {
    const cs = candleSeries.current;
    if (!cs) return;
    if (mark === null) {
      if (markLine.current) cs.removePriceLine(markLine.current);
      markLine.current = null;
      return;
    }
    if (!markLine.current) {
      markLine.current = cs.createPriceLine({
        price: mark, color: "#6d7cff", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "Mark",
      });
    } else {
      markLine.current.applyOptions({ price: mark });
    }
  }, [mark]);

  function zoom(factor: number) {
    const ts = chart.current?.timeScale();
    const r = ts?.getVisibleLogicalRange();
    if (!ts || !r) return;
    const mid = (r.from + r.to) / 2;
    const half = ((r.to - r.from) / 2) * factor;
    ts.setVisibleLogicalRange({ from: mid - half, to: mid + half });
  }

  function chooseTf(next: Timeframe) {
    localStorage.setItem("yktrade_tf", next);
    setTf(next);
  }

  const shown = hover ?? last.current;
  const d = priceDecimals(symbol);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-line px-2">
        <div className="flex items-center gap-0.5" role="group" aria-label="Timeframe">
          {TIMEFRAMES.map((t) => (
            <button
              key={t}
              onClick={() => chooseTf(t)}
              className={cn(
                "h-6 cursor-pointer rounded-sm px-2 text-[11px] font-medium transition-colors",
                t === tf ? "bg-raised text-fg" : "text-muted hover:text-fg-dim",
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-0.5">
          <span className="mr-2 hidden text-[10px] text-faint sm:inline">Binance USDⓈ-M · {symbol}</span>
          <ChartButton label="Zoom in" onClick={() => zoom(0.7)}><Plus /></ChartButton>
          <ChartButton label="Zoom out" onClick={() => zoom(1.4)}><Minus /></ChartButton>
          <ChartButton label="Fit all" onClick={() => chart.current?.timeScale().fitContent()}><Maximize2 /></ChartButton>
          <ChartButton label="Back to latest" onClick={() => chart.current?.timeScale().scrollToRealTime()}><RotateCcw /></ChartButton>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        {shown && (
          <div className="num pointer-events-none absolute left-2 top-1.5 z-10 flex flex-wrap gap-x-2.5 text-[11px]">
            {(["open", "high", "low", "close"] as const).map((k) => (
              <span key={k} className="text-muted">
                {k[0].toUpperCase()}{" "}
                <span className={shown.close >= shown.open ? "text-up" : "text-down"}>{fmtPrice(shown[k], d)}</span>
              </span>
            ))}
            <span className="text-muted">Vol <span className="text-fg-dim">{fmtCompact(shown.volume)}</span></span>
          </div>
        )}
        <div ref={box} className="absolute inset-0" />
        {isLoading && (
          <div className="absolute inset-0 flex items-end gap-1 bg-panel p-6">
            {Array.from({ length: 40 }, (_, i) => (
              <Skeleton key={i} className="flex-1" style={{ height: `${25 + ((i * 37) % 55)}%` }} />
            ))}
          </div>
        )}
        {isError && (
          <div className="absolute inset-0 grid place-items-center bg-panel text-xs text-muted">
            Couldn't load candles from Binance. Check your internet connection.
          </div>
        )}
      </div>
    </div>
  );
}

function ChartButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Tooltip content={label} side="bottom">
      <Button variant="ghost" size="icon" className="size-6" onClick={onClick} aria-label={label}>{children}</Button>
    </Tooltip>
  );
}

function toBar(c: Candle) {
  return { time: c.time as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close };
}

function toVol(c: Candle) {
  return { time: c.time as UTCTimestamp, value: c.volume, color: c.close >= c.open ? "rgba(31,191,128,0.35)" : "rgba(239,69,96,0.35)" };
}
