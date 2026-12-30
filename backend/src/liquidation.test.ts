import { test } from "node:test";
import assert from "node:assert/strict";
import { liqPrice, shouldLiquidate } from "./liquidation.ts";

const long = { side: "buy" as const, qty: 0.01, entryPrice: 48000, margin: 48 };
const short = { side: "sell" as const, qty: 0.01, entryPrice: 48000, margin: 48 };

test("long liquidation price", () => {
  assert.equal(Math.round(liqPrice(long, 0.005)), 43417);
});

test("long: safe above the line, liquidated below", () => {
  assert.equal(shouldLiquidate(long, 44000, 0.005), false);
  assert.equal(shouldLiquidate(long, 43000, 0.005), true);
});

test("short liquidation price", () => {
  assert.equal(Math.round(liqPrice(short, 0.005)), 52537);
});

test("short: safe below the line, liquidated above", () => {
  assert.equal(shouldLiquidate(short, 52000, 0.005), false);
  assert.equal(shouldLiquidate(short, 53000, 0.005), true);
});

test("price never moved: not liquidated", () => {
  assert.equal(shouldLiquidate(long, 48000, 0.005), false);
});