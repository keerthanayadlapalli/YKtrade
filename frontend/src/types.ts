export type Side = "buy" | "sell";

export type Market = { symbol: string; name: string; maxLeverage: number };

export type Order = {
  id: string;
  marketSymbol: string;
  side: Side;
  qty: number;
  price: number;
  createdAt: string;
};

export type PriceLevel = { price: number; qty: number };

export type Book = {
  symbol: string;
  bestBid: number | null;
  bestAsk: number | null;
  spread: number | null;
  bids: PriceLevel[];
  asks: PriceLevel[];
};
