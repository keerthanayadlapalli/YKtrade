import { test } from "node:test";
import assert from "node:assert/strict";
import { OrderBook, type BookOrder } from "./orderbook.ts";

function order(id: string, side: "buy" | "sell", price: number, qty = 1): BookOrder {
  return { id, userId: "u1", side, price, qty };
}

test("no cross: the order just waits in the book", () => {
  const book = new OrderBook();
  book.place(order("s1", "sell", 101));
  const fills = book.place(order("b1", "buy", 100));
  assert.deepEqual(fills, []);
  assert.equal(book.bestBid(), 100);
  assert.equal(book.bestAsk(), 101);
});

test("exact match: both orders are filled and leave the book", () => {
  const book = new OrderBook();
  book.place(order("s1", "sell", 100, 2));
  const fills = book.place(order("b1", "buy", 100, 2));
  assert.deepEqual(fills, [{ makerOrderId: "s1", takerOrderId: "b1", price: 100, qty: 2 }]);
  assert.equal(book.asks.length, 0);
  assert.equal(book.bids.length, 0);
});

test("trade happens at the waiting order's price", () => {
  const book = new OrderBook();
  book.place(order("s1", "sell", 100));
  const fills = book.place(order("b1", "buy", 105));
  assert.equal(fills[0].price, 100);
});

test("partial fill: the rest of the waiting order stays", () => {
  const book = new OrderBook();
  book.place(order("s1", "sell", 100, 5));
  book.place(order("b1", "buy", 100, 2));
  assert.deepEqual(book.depth().asks, [{ price: 100, qty: 3 }]);
});

test("partial fill: the rest of the new order waits in the book", () => {
  const book = new OrderBook();
  book.place(order("s1", "sell", 100, 1));
  const fills = book.place(order("b1", "buy", 100, 3));
  assert.equal(fills.length, 1);
  assert.deepEqual(book.depth().bids, [{ price: 100, qty: 2 }]);
  assert.equal(book.asks.length, 0);
});

test("a big order eats through several prices, best price first", () => {
  const book = new OrderBook();
  book.place(order("s1", "sell", 101, 1));
  book.place(order("s2", "sell", 100, 1));
  book.place(order("s3", "sell", 102, 1));
  const fills = book.place(order("b1", "buy", 101, 3));
  assert.deepEqual(fills.map((f) => [f.makerOrderId, f.price]), [["s2", 100], ["s1", 101]]);
  assert.deepEqual(book.depth(), { bids: [{ price: 101, qty: 1 }], asks: [{ price: 102, qty: 1 }] });
});

test("same price: the older waiting order trades first", () => {
  const book = new OrderBook();
  book.place(order("old", "buy", 100, 1));
  book.place(order("new", "buy", 100, 1));
  const fills = book.place(order("s1", "sell", 100, 1));
  assert.equal(fills[0].makerOrderId, "old");
  assert.equal(book.bids[0].id, "new");
});

test("decimal dust doesn't leave a tiny order behind", () => {
  const book = new OrderBook();
  book.place(order("s1", "sell", 100, 0.1));
  book.place(order("s2", "sell", 100, 0.2));
  book.place(order("b1", "buy", 100, 0.3));
  assert.equal(book.asks.length, 0);
  assert.equal(book.bids.length, 0);
});