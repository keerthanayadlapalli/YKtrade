import { test } from "node:test";
import assert from "node:assert/strict";
import { positionSize, initialMargin, maintenanceMargin, pnl, equity, isLiquidated, liquidationPrice } from "./trading.ts";

function assertClose(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `expected ${expected}, got ${actual}`);
}

test("position size = qty × price", () => {
  assert.equal(positionSize(2, 3000), 6000);
});

test("initial margin = position size ÷ leverage", () => {
  assert.equal(initialMargin(0.1, 50000, 10), 500);
  assert.equal(initialMargin(2, 3000, 10), 600);
});

test("maintenance margin = position size × rate", () => {
  assertClose(maintenanceMargin(1, 50000, 0.005), 250);
});

test("long PnL: price up = profit, price down = loss", () => {
  assert.equal(pnl("long", 1, 50000, 51000), 1000);
  assert.equal(pnl("long", 3, 40000, 39000), -3000);
});

test("short PnL: price down = profit, price up = loss", () => {
  assert.equal(pnl("short", 2, 3000, 2800), 400);
  assert.equal(pnl("short", 2, 3000, 3100), -200);
});

test("equity = margin + unrealized PnL", () => {
  assert.equal(equity(500, -200), 300);
});

test("liquidated when equity ≤ maintenance margin", () => {
  assert.equal(isLiquidated(300, 250), false);
  assert.equal(isLiquidated(250, 250), true);
  assert.equal(isLiquidated(100, 250), true);
});

test("liquidation price without maintenance", () => {
  assertClose(liquidationPrice("long", 50000, 10), 45000);
  assertClose(liquidationPrice("long", 3000, 5), 2400);
  assertClose(liquidationPrice("short", 3000, 5), 3600);
});

test("liquidation price with maintenance", () => {
  assertClose(liquidationPrice("long", 50000, 10, 0.005), 45250);
  assertClose(liquidationPrice("short", 50000, 10, 0.005), 54750);
});