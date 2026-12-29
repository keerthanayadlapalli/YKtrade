export type Side = "buy" | "sell";

export type Market = { symbol: string; name: string; maxLeverage: number };

export type Order = {
  id: string;
  marketSymbol: string;
  side: Side;
  qty: number;
  price: number;
  filledQty: number;
  status: "open" | "filled" | "cancelled";
  createdAt: string;
};

export type Trade = {
  id: string;
  marketSymbol: string;
  price: number;
  qty: number;
  createdAt: string;
};

export type Fill = { makerOrderId: string; takerOrderId: string; price: number; qty: number };

export type PriceLevel = { price: number; qty: number };

export type Book = {
  symbol: string;
  bestBid: number | null;
  bestAsk: number | null;
  spread: number | null;
  bids: PriceLevel[];
  asks: PriceLevel[];
};

export type Balance = { balance: number; locked: number };

export type Position = {
  market: string;
  side: "long" | "short";
  qty: number;
  entryPrice: number;
  markPrice: number;
  margin: number;
  unrealizedPnl: number;
};
