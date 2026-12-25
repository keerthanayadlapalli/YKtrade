import { OrderBook } from "./orderbook.ts";

// One order book per market, kept in memory while the server runs.
const books = new Map<string, OrderBook>();

export function getBook(symbol: string): OrderBook {
  let book = books.get(symbol);
  if (!book) {
    book = new OrderBook();
    books.set(symbol, book);
  }
  return book;
}