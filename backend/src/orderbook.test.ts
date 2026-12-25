import { test } from "node:test";
import assert from "node:assert/strict";
import { OrderBook, type BookOrder } from "./orderbook.ts";

function order(id: string, side: "buy" | "sell", price: number, qty = 1): BookOrder {
  return { id, userId: "u1", side, price, qty };
}

test("buy orders: highest price first", () => {
  const book = new OrderBook();
  book.add(order("a", "buy", 100));
  book.add(order("b", "buy", 102));
  book.add(order("c", "buy", 101));
  assert.deepEqual(book.bids.map((o) => o.id), ["b", "c", "a"]);
});

test("sell orders: lowest price first", () => {
  const book = new OrderBook();
  book.add(order("a", "sell", 105));
  book.add(order("b", "sell", 103));
  book.add(order("c", "sell", 104));
  assert.deepEqual(book.asks.map((o) => o.id), ["b", "c", "a"]);
});

test("same price: first come, first served", () => {
  const book = new OrderBook();
  book.add(order("first", "buy", 100));
  book.add(order("second", "buy", 100));
  book.add(order("better", "buy", 101));
  book.add(order("third", "buy", 100));
  assert.deepEqual(book.bids.map((o) => o.id), ["better", "first", "second", "third"]);
});

test("best bid, best ask and spread", () => {
  const book = new OrderBook();
  assert.equal(book.bestBid(), null);
  assert.equal(book.spread(), null);
  book.add(order("a", "buy", 99));
  book.add(order("b", "buy", 100));
  book.add(order("c", "sell", 102));
  book.add(order("d", "sell", 101));
  assert.equal(book.bestBid(), 100);
  assert.equal(book.bestAsk(), 101);
  assert.equal(book.spread(), 1);
});

test("cancel removes the order", () => {
  const book = new OrderBook();
  book.add(order("a", "buy", 100));
  book.add(order("b", "sell", 101));
  assert.equal(book.cancel("b"), true);
  assert.equal(book.asks.length, 0);
  assert.equal(book.cancel("nope"), false);
});

test("depth adds up qty at each price", () => {
  const book = new OrderBook();
  book.add(order("a", "buy", 100, 2));
  book.add(order("b", "buy", 100, 3));
  book.add(order("c", "buy", 99, 1));
  book.add(order("d", "sell", 101, 4));
  assert.deepEqual(book.depth(), {
    bids: [{ price: 100, qty: 5 }, { price: 99, qty: 1 }],
    asks: [{ price: 101, qty: 4 }],
  });
});