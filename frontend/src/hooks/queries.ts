import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/endpoints.ts";
import { useAuthStore } from "@/stores/auth.ts";
import type { PlaceOrderInput } from "@/types/api.ts";

// All server state lives here. Today these hooks poll the backend;
// when the backend gets WebSockets (Day 14) only this file needs to change.

export const POLL = { price: 1000, book: 2000, account: 2000 } as const;

export const keys = {
  markets: ["markets"] as const,
  markPrice: (s: string) => ["markPrice", s] as const,
  book: (s: string) => ["orderBook", s] as const,
  trades: (s: string) => ["trades", s] as const,
  balance: (t: string | null) => ["balance", t] as const,
  positions: (t: string | null) => ["positions", t] as const,
  orders: (t: string | null) => ["orders", t] as const,
};

export function useMarkets() {
  return useQuery({ queryKey: keys.markets, queryFn: api.markets, staleTime: 5 * 60_000 });
}

export function useMarket(symbol: string) {
  const { data } = useMarkets();
  return data?.find((m) => m.symbol === symbol);
}

/**
 * Live mark price. `price` is null whenever the backend has no fresh price
 * or can't be reached, so a stale number is never shown as live.
 */
export function useMarkPrice(symbol: string) {
  const q = useQuery({
    queryKey: keys.markPrice(symbol),
    queryFn: () => api.markPrice(symbol),
    refetchInterval: POLL.price,
    retry: false,
  });
  const price = q.isError ? null : (q.data?.markPrice ?? null);
  return { price, isLoading: q.isLoading, isLive: price !== null };
}

export function useOrderBook(symbol: string) {
  return useQuery({
    queryKey: keys.book(symbol),
    queryFn: () => api.orderBook(symbol),
    refetchInterval: POLL.book,
  });
}

export function useTrades(symbol: string) {
  return useQuery({
    queryKey: keys.trades(symbol),
    queryFn: () => api.trades(symbol),
    refetchInterval: POLL.book,
  });
}

function useToken() {
  return useAuthStore((s) => s.token);
}

export function useBalance() {
  const token = useToken();
  return useQuery({
    queryKey: keys.balance(token),
    queryFn: api.balance,
    refetchInterval: POLL.account,
    enabled: !!token,
  });
}

export function usePositions() {
  const token = useToken();
  return useQuery({
    queryKey: keys.positions(token),
    queryFn: api.positions,
    refetchInterval: POLL.account,
    enabled: !!token,
    placeholderData: keepPreviousData,
  });
}

export function useOrders() {
  const token = useToken();
  return useQuery({
    queryKey: keys.orders(token),
    queryFn: api.orders,
    refetchInterval: POLL.account,
    enabled: !!token,
  });
}

/** Refresh everything an order or deposit can change. */
function useInvalidateAccount() {
  const qc = useQueryClient();
  return (symbol?: string) => {
    qc.invalidateQueries({ queryKey: ["balance"] });
    qc.invalidateQueries({ queryKey: ["positions"] });
    qc.invalidateQueries({ queryKey: ["orders"] });
    if (symbol) {
      qc.invalidateQueries({ queryKey: keys.book(symbol) });
      qc.invalidateQueries({ queryKey: keys.trades(symbol) });
    }
  };
}

export function usePlaceOrder() {
  const invalidate = useInvalidateAccount();
  return useMutation({
    mutationFn: (input: PlaceOrderInput) => api.placeOrder(input),
    onSettled: (_d, _e, input) => invalidate(input.market),
  });
}

export function useCancelOrder() {
  const invalidate = useInvalidateAccount();
  return useMutation({
    mutationFn: ({ id }: { id: string; market: string }) => api.cancelOrder(id),
    onSettled: (_d, _e, v) => invalidate(v.market),
  });
}

export function useDeposit() {
  const invalidate = useInvalidateAccount();
  return useMutation({ mutationFn: (amount: number) => api.deposit(amount), onSettled: () => invalidate() });
}
