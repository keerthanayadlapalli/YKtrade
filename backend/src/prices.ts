const prices = new Map<string, { price: number; at: number }>();

export function getPrice(symbol: string): number | undefined {
  const entry = prices.get(symbol);

  if (!entry || Date.now() - entry.at > 10_000) return undefined;

  return entry.price;
}

export function startPriceFeed(symbols: string[]) {
  const streams = symbols.map((s) => `${s.toLowerCase()}@markPrice@1s`).join("/");
    const ws = new WebSocket(`wss://fstream.binance.com/market/stream?streams=${streams}`);

  ws.onopen = () => console.log("Price feed connected");
    ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    const price = Number(msg.data?.p);
    if (Number.isFinite(price) && price > 0) {
      prices.set(msg.data.s, { price, at: Date.now() });
    }
  };
    ws.onclose = () => {
    console.log("Price feed closed, reconnecting in 3s");
    setTimeout(() => startPriceFeed(symbols), 3000);
  };
}