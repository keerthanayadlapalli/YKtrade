export type Side = "long" | "short";

export function positionSize(qty: number, price: number): number {
  return qty * price;
}

export function initialMargin(qty: number, price: number, leverage: number): number {
  return positionSize(qty, price) / leverage;
}

export function maintenanceMargin(qty: number, price: number, rate: number): number {
  return positionSize(qty, price) * rate;
}

export function pnl(side: Side, qty: number, entryPrice: number, price: number): number {
  return side === "long" ? (price - entryPrice) * qty : (entryPrice - price) * qty;
}

export function equity(margin: number, unrealizedPnl: number): number {
  return margin + unrealizedPnl;
}

export function isLiquidated(currentEquity: number, maintenance: number): boolean {
  return currentEquity <= maintenance;
}

export function liquidationPrice(side: Side, entryPrice: number, leverage: number, maintenanceRate = 0): number {
  return side === "long"
    ? entryPrice * (1 - 1 / leverage + maintenanceRate)
    : entryPrice * (1 + 1 / leverage - maintenanceRate);
}