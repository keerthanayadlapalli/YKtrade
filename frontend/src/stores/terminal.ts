import { create } from "zustand";
import type { Side } from "@/types/api.ts";

export type MobilePane = "chart" | "book" | "trades" | "trade";

type TerminalState = {
  market: string;
  setMarket: (symbol: string) => void;
  /** A price picked from the order book, chart or "use mark" link → fills the order form. */
  pickedPrice: { value: number; nonce: number } | null;
  pickPrice: (value: number) => void;
  /** Side preselected from elsewhere (e.g. mobile Buy/Sell bar). */
  side: Side;
  setSide: (side: Side) => void;
  mobilePane: MobilePane;
  setMobilePane: (pane: MobilePane) => void;
};

export const useTerminalStore = create<TerminalState>((set) => ({
  market: localStorage.getItem("yktrade_market") ?? "BTCUSDT",
  setMarket: (symbol) => {
    localStorage.setItem("yktrade_market", symbol);
    set({ market: symbol, pickedPrice: null });
  },
  pickedPrice: null,
  pickPrice: (value) => set({ pickedPrice: { value, nonce: Date.now() } }),
  side: "buy",
  setSide: (side) => set({ side }),
  mobilePane: "chart",
  setMobilePane: (pane) => set({ mobilePane: pane }),
}));
