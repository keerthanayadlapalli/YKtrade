// Shapes returned by the YKtrade backend. Kept in one place so the rest
// of the app never guesses at response formats.

export type Side = "buy" | "sell";
export type OrderStatus = "open" | "filled" | "cancelled";

export type Market = { symbol: string; name: string; maxLeverage: number };

/** GET /prices/:symbol. The backend answers 503 when it has no fresh price. */
export type MarkPrice = { symbol: string; markPrice: number };

export type PriceLevel = { price: number; qty: number };

export type OrderBook = {
  symbol: string;
  bestBid: number | null;
  bestAsk: number | null;
  spread: number | null;
  bids: PriceLevel[];
  asks: PriceLevel[];
};

/** A trade has no buyer/seller side: only the maker and taker order ids. */
export type Trade = {
  id: string;
  marketSymbol: string;
  price: number;
  qty: number;
  makerOrderId: string;
  takerOrderId: string;
  createdAt: string;
};

export type Order = {
  id: string;
  userId: string;
  marketSymbol: string;
  side: Side;
  price: number;
  qty: number;
  filledQty: number;
  status: OrderStatus;
  leverage: number;
  createdAt: string;
};

export type Fill = { makerOrderId: string; takerOrderId: string; price: number; qty: number };

export type PlacedOrder = Order & { fills: Fill[] };

/** `balance` is already the free amount: margin moves out of it into `locked`. */
export type Balance = { balance: number; locked: number };

export type Position = {
  market: string;
  side: "long" | "short";
  qty: number;
  entryPrice: number;
  markPrice: number;
  margin: number;
  unrealizedPnl: number;
  /** Not returned yet: liquidation is being built (backend Day 13). */
  liquidationPrice?: number;
};

export type PlaceOrderInput = { market: string; side: Side; price: number; qty: number; leverage: number };
