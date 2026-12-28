import { test } from "node:test";
import assert from "node:assert/strict";
import { applyFill } from "./positions.ts";

test("grow: new position", () => {
  const r = applyFill(null, { side: "buy", qty: 2, price: 100, margin: 100 });
  assert.deepEqual(r.position, { side: "buy", qty: 2, entryPrice: 100, margin: 100 });
  assert.equal(r.released, 0);
});

test("grow: average entry price", () => {
  const pos = { side: "buy" as const, qty: 2, entryPrice: 100, margin: 100 };
  const r = applyFill(pos, { side: "buy", qty: 2, price: 110, margin: 110 });
  assert.equal(r.position?.qty, 4);
  assert.equal(r.position?.entryPrice, 105);
  assert.equal(r.position?.margin, 210);
});

test("shrink: partial close with profit", () => {
  const pos = { side: "buy" as const, qty: 4, entryPrice: 100, margin: 200 };
  const r = applyFill(pos, { side: "sell", qty: 1, price: 120, margin: 60 });
  assert.equal(r.realizedPnl, 20);      // (120 - 100) × 1
  assert.equal(r.position?.qty, 3);
  assert.equal(r.position?.margin, 150); // 3/4 of 200 stays
  assert.equal(r.released, 110);         // 50 from position + 60 from the sell order
});

test("shrink: full close with loss", () => {
  const pos = { side: "buy" as const, qty: 2, entryPrice: 100, margin: 100 };
  const r = applyFill(pos, { side: "sell", qty: 2, price: 90, margin: 90 });
  assert.equal(r.position, null);
  assert.equal(r.realizedPnl, -20);
  assert.equal(r.released, 190);
});

test("short profits when price falls", () => {
  const pos = { side: "sell" as const, qty: 1, entryPrice: 100, margin: 50 };
  const r = applyFill(pos, { side: "buy", qty: 1, price: 80, margin: 40 });
  assert.equal(r.position, null);
  assert.equal(r.realizedPnl, 20);
});

test("flip: long 2 then sell 5 → short 3", () => {
  const pos = { side: "buy" as const, qty: 2, entryPrice: 100, margin: 100 };
  const r = applyFill(pos, { side: "sell", qty: 5, price: 110, margin: 275 });
  assert.equal(r.realizedPnl, 20);                     // (110 - 100) × 2
  assert.deepEqual(r.position, { side: "sell", qty: 3, entryPrice: 110, margin: 165 });
  assert.equal(r.released, 210);                       // 100 position + 110 (2/5 of 275)
});