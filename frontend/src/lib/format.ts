// Number and time formatting used across the terminal.

const priceCache = new Map<number, Intl.NumberFormat>();

/** Price with a fixed number of decimals, e.g. 48,067.35 */
export function fmtPrice(n: number, decimals = 2): string {
  let f = priceCache.get(decimals);
  if (!f) {
    f = new Intl.NumberFormat("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    priceCache.set(decimals, f);
  }
  return f.format(n);
}

/** Quantity: trims trailing zeros, up to 6 decimals. */
export function fmtQty(n: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(+n.toFixed(8));
}

/** USDT amount, 2 decimals. */
export function fmtUsd(n: number): string {
  return fmtPrice(n, 2);
}

/** Signed USDT amount, e.g. +12.40 / −3.10 */
export function fmtSigned(n: number): string {
  const s = fmtUsd(Math.abs(n));
  if (n > 0) return `+${s}`;
  if (n < 0) return `−${s}`;
  return s;
}

/** Signed percentage, e.g. +1.24% */
export function fmtPct(n: number, decimals = 2): string {
  const s = Math.abs(n).toFixed(decimals);
  if (n > 0) return `+${s}%`;
  if (n < 0) return `−${s}%`;
  return `${s}%`;
}

/** Large numbers: 1.2K, 3.4M, 5.6B */
export function fmtCompact(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n);
}

export function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", { hour12: false });
}

export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })} ${d.toLocaleTimeString("en-GB", { hour12: false })}`;
}

/** Decimals to show for a market's prices. */
export function priceDecimals(symbol: string): number {
  return symbol.startsWith("BTC") ? 1 : 2;
}

/** "BTCUSDT" → { base: "BTC", quote: "USDT" } */
export function splitSymbol(symbol: string): { base: string; quote: string } {
  const quote = symbol.endsWith("USDT") ? "USDT" : symbol.slice(-3);
  return { base: symbol.slice(0, symbol.length - quote.length), quote };
}
