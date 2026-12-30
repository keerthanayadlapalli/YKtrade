import { ApiError, request } from "./client.ts";
import type {
  Balance, Market, MarkPrice, Order, OrderBook, PlacedOrder, PlaceOrderInput, Position, Trade,
} from "@/types/api.ts";

// Every backend route the frontend uses, typed. Nothing else calls fetch.
export const api = {
  // Auth
  login: (login: string, password: string) => request<{ token: string }>("/auth/login", "POST", { login, password }),
  signup: (username: string, email: string, password: string) =>
    request<{ id: string; username: string; email: string }>("/auth/signup", "POST", { username, email, password }),
  requestOtp: (phone: string) => request<{ message: string }>("/auth/otp/request", "POST", { phone }),
  verifyOtp: (phone: string, code: string) => request<{ token: string }>("/auth/otp/verify", "POST", { phone, code }),
  logout: () => request<{ message: string }>("/auth/logout", "POST"),

  // Public market data
  markets: () => request<Market[]>("/markets"),
  orderBook: (symbol: string) => request<OrderBook>(`/orderbook/${symbol}`),
  trades: (symbol: string) => request<Trade[]>(`/trades/${symbol}`),
  /** Returns null when the backend has no fresh price (503), never a stale one. */
  markPrice: async (symbol: string): Promise<MarkPrice | null> => {
    try {
      return await request<MarkPrice>(`/prices/${symbol}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) return null;
      throw err;
    }
  },

  // Account (needs a token)
  balance: () => request<Balance>("/balance"),
  deposit: (amount: number) => request<Balance>("/deposit", "POST", { amount }),
  positions: () => request<Position[]>("/positions"),
  orders: () => request<Order[]>("/orders"),
  placeOrder: (input: PlaceOrderInput) => request<PlacedOrder>("/orders", "POST", input),
  cancelOrder: (id: string) => request<{ message: string }>(`/orders/${id}`, "DELETE"),
};
