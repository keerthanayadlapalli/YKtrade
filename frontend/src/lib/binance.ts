// Binance USDⓈ-M futures public market data, read directly by the browser.
// Our backend takes its mark price from the same futures market, so the chart
// and the 24h stats line up with what positions are valued at.

const REST = "https://fapi.binance.com/fapi/v1";
const WS = "wss://fstream.binance.com/market/ws";

export const TIMEFRAMES = ["1m", "5m", "15m", "1h", "4h", "1d"] as const;
export type Timeframe = (typeof TIMEFRAMES)[number];

export type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number };

export type Ticker24h = {
  lastPrice: number;
  priceChange: number;
  priceChangePercent: number;
  highPrice: number;
  lowPrice: number;
  volume: number;
  quoteVolume: number;
};

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Binance request failed (${res.status})`);
  return res.json() as Promise<T>;
}

type RawKline = [number, string, string, string, string, string, ...unknown[]];

export async function fetchCandles(symbol: string, tf: Timeframe, limit = 500): Promise<Candle[]> {
  const rows = await get<RawKline[]>(`${REST}/klines?symbol=${symbol}&interval=${tf}&limit=${limit}`);
  return rows.map((k) => ({
    time: Math.floor(k[0] / 1000),
    open: +k[1],
    high: +k[2],
    low: +k[3],
    close: +k[4],
    volume: +k[5],
  }));
}

export async function fetchTicker24h(symbol: string): Promise<Ticker24h> {
  const t = await get<Record<string, string>>(`${REST}/ticker/24hr?symbol=${symbol}`);
  return {
    lastPrice: +t.lastPrice,
    priceChange: +t.priceChange,
    priceChangePercent: +t.priceChangePercent,
    highPrice: +t.highPrice,
    lowPrice: +t.lowPrice,
    volume: +t.volume,
    quoteVolume: +t.quoteVolume,
  };
}

/**
 * Live candle updates. Calls onCandle for every kline message and
 * reconnects after 3 s if the connection drops. Returns a stop function.
 */
export function subscribeCandles(symbol: string, tf: Timeframe, onCandle: (c: Candle) => void): () => void {
  let ws: WebSocket | null = null;
  let stopped = false;
  let retry: ReturnType<typeof setTimeout> | undefined;

  const connect = () => {
    ws = new WebSocket(`${WS}/${symbol.toLowerCase()}@kline_${tf}`);
    ws.onmessage = (event) => {
      const k = JSON.parse(event.data)?.k;
      if (!k) return;
      onCandle({ time: Math.floor(k.t / 1000), open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v });
    };
    ws.onclose = () => {
      if (!stopped) retry = setTimeout(connect, 3000);
    };
  };
  connect();

  return () => {
    stopped = true;
    clearTimeout(retry);
    ws?.close();
  };
}
