# Day 8: Order book

**Order book:** two lists of orders waiting to trade
- **Bids** (buyers) → highest price first
- **Asks** (sellers) → lowest price first
- Same price → first come, first served

**Words**
- **Limit order** → buy/sell qty at a chosen price
- **Best bid / best ask** → top of each list
- **Spread** → best ask − best bid
- **Depth** → total qty at each price (what exchanges show)

**Files**
| File | Does |
|---|---|
| `orderbook.ts` | `OrderBook` class: add, cancel, bestBid, bestAsk, spread, depth |
| `orderbook.test.ts` | 6 tests for the sorting rules |
| `books.ts` | One book per market (`Map` symbol → book) |

**Adding an order** (`add`)
1. **Pick the list:** buy → bids, sell → asks
2. **Find the first worse price** → buy: lower, sell: higher
3. **Insert before it** → same price stays behind older orders (time priority, no timestamp needed)

**Routes**
| Route | Does |
|---|---|
| `POST /orders` | Now needs `price` → saved in DB + added to book |
| `GET /orderbook/:symbol` | Best bid, best ask, spread, depth. No login |
| `DELETE /orders/:id` | Cancel your own order → removed from book + DB |

**Schema:** `price Float` on `Order` → old test orders deleted first (no price to fill in)

**Book lives in memory**
- Fast, but wiped on restart
- Fix: on startup, load orders from DB → oldest first (keeps queue order)

**Why**
- Save to DB first → order gets its `id`, book uses the same one
- Cancel checks `id` + `userId` → can't cancel others' orders
- `/orderbook/DOGE` → 404, doesn't create a fake book
- Docker restarted → containers stop → `docker compose up -d` (fix: `restart: unless-stopped`)

**Problem left:** buy at 50300 + sell at 50200 just sit there → **crossed book**, negative spread. They should trade → matching engine. Filled orders must not reload on restart → order status
