import { useQuery } from "@tanstack/react-query";
import { fetchCandles, fetchTicker24h, type Timeframe } from "@/lib/binance.ts";

/** 24h change, high, low and volume from Binance (our backend doesn't track these). */
export function useTicker24h(symbol: string) {
  return useQuery({
    queryKey: ["binance", "ticker24h", symbol],
    queryFn: () => fetchTicker24h(symbol),
    refetchInterval: 5000,
    retry: 1,
  });
}

/** Historical candles; live updates are streamed by the chart itself. */
export function useCandles(symbol: string, tf: Timeframe) {
  return useQuery({
    queryKey: ["binance", "candles", symbol, tf],
    queryFn: () => fetchCandles(symbol, tf),
    staleTime: Infinity,
    retry: 1,
  });
}
