import { equity, isLiquidated, maintenanceMargin, pnl } from "./trading.ts";
import { direction } from "./positions.ts";
import type { OrderSide } from "./orderbook.ts";

export type LiqPosition = { side: OrderSide; qty: number; entryPrice: number; margin: number };

export function shouldLiquidate(p: LiqPosition, markPrice: number, rate: number): boolean {
  const unrealized = pnl(direction(p.side), p.qty, p.entryPrice, markPrice);
  const currentEquity = equity(p.margin, unrealized);
  return isLiquidated(currentEquity, maintenanceMargin(p.qty, markPrice, rate));
}

export function liqPrice(p: LiqPosition, rate: number): number {
  const marginPerUnit = p.margin / p.qty;
  return p.side === "buy"
    ? (p.entryPrice - marginPerUnit) / (1 - rate)
    : (p.entryPrice + marginPerUnit) / (1 + rate);
}