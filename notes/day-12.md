# Day 12: Live prices from Binance

**Idea:** value positions at the real market price, not our own last trade

**Words**
- **HTTP** → ask once, answer once, done
- **WebSocket** → connect once, line stays open, server pushes every change
- **Mark price** → price used to value positions (now: Binance futures)
- **Price band** → orders must be close to the mark price

**The stream** (free, no key)
- `wss://fstream.binance.com/market/stream?streams=btcusdt@markPrice@1s/ethusdt@markPrice@1s`
- Our backend = client, Binance = server
- Combined stream → both markets on one connection
- Message → `{ stream, data: { s: "BTCUSDT", p: "48189.17" } }` → `s` symbol, `p` price (string)
- Our market names = Binance names → no mapping needed

**`prices.ts`**
- `prices` → Map: symbol → `{ price, at }`
- `getPrice(symbol)` → price, or `undefined` if none or older than 10 s
- `startPriceFeed(symbols)` → connect, store each message, reconnect on close

**Feed flow**
1. **Startup** → collect market symbols from DB → `startPriceFeed`
2. **Build URL** → lowercase + `@markPrice@1s`, joined with `/`
3. **`onmessage`** → `JSON.parse` → `Number(p)` → only finite and > 0 → store with time
4. **`onclose`** → wait 3 s → start again

**Routes**
| Route | Does |
|---|---|
| `GET /prices/:symbol` | Live mark price, 503 if none |
| `GET /positions` | Now uses `getPrice(...) ?? entryPrice` |
| `POST /orders` | No live price → 503. More than 10% from mark → 400 |

**Why**
- WebSocket, not HTTP → prices change every second, no asking again and again
- 10 s stale rule → frozen price is dangerous, "don't know" is safer than wrong
- Function, not exported Map → stale rule lives in one place
- No `onerror` → a failed connection always fires `onclose` too
- Wait 3 s before reconnect → don't hammer Binance while it's down
- Binance price, not our last trade → our few users can't push it around
- 503 → server is fine, price just not available right now
- Price band → no buying BTC at 100 when it's 48,000 → no fake profit
- No live price → refuse order → can't check the band blindly

**Screen** (frontend): mark price, balance + deposit, leverage + margin preview, positions with live PnL

**Problem left:** losing positions are valued right but never closed → balance can go below zero (liquidation fixes this)
