# Day 9: Matching engine

**Idea:** new order → trade with the other side first → leftover waits in the book
- Buy trades with sellers at ≤ its price, cheapest first
- Sell trades with buyers at ≥ its price, highest first
- Stops when filled or prices don't meet

**Words**
- **Maker** → order already waiting in the book
- **Taker** → new order that trades with it
- **Fill** → one trade between a maker and a taker
- Trade price = **maker's price**

**`place(order)`** (in `orderbook.ts`)
1. **Look at the other side** → buy: asks, sell: bids
2. **Best order first** → `opposite[0]` (already sorted)
3. **Prices cross?** → no → stop
4. **Trade the smaller qty** → `Math.min`
5. **Maker empty?** → remove (`shift`)
6. **Leftover** → `add` to the book

`add` → only for reloading at startup. `place` → every new order

**Decimal dust:** 0.1 + 0.2 ≠ 0.3 → leftover below `1e-9` counts as zero

**Schema** (1 migration)
- `Order` → `filledQty` (traded so far), `status` (`open` / `filled` / `cancelled`)
- `Trade` → price, qty, `makerOrderId`, `takerOrderId`
- Named relations (`"MakerTrades"`, `"TakerTrades"`) → `Trade` points to `Order` twice

**New order flow** (`POST /orders`)
1. **Save order** → status open
2. **Match** → `place()` returns fills
3. **Save each fill** in one **transaction** → trade row + `filledQty` on both orders → filled when nothing left
4. **Reply** → updated order + fills

**Routes**
| Route | Does |
|---|---|
| `POST /orders` | Matches first, saves trades |
| `DELETE /orders/:id` | Only open orders → status `cancelled` (kept as history) |
| `GET /trades/:symbol` | Newest 20 trades. No login |

**Startup:** load only `open` orders → qty = `qty − filledQty`

**Why**
- **Transaction** → trade + both order updates happen together or not at all
- Cancel = update, not delete → trades point to the order
- Types don't catch logic bugs (`qty: filledQty` passed the check) → tests do
- `DELETE FROM "Order"` → quotes because `ORDER` is a SQL word. No `WHERE` = every row

**Problem left:** book changes in memory before the DB saves → crash in between = mismatch. Orders don't check balance → anyone can trade money they don't have
