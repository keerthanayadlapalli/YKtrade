# Day 9: Matching engine

## Part 1: Matching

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

`add` → only for reloading the book. `place` → every new order

**Decimal dust:** 0.1 + 0.2 ≠ 0.3 → leftover below `1e-9` counts as zero

**Schema** (1 migration)
- `Order` → `filledQty` (traded so far), `status` (`open` / `filled` / `cancelled`)
- `Trade` → price, qty, `makerOrderId`, `takerOrderId`
- Named relations (`"MakerTrades"`, `"TakerTrades"`) → `Trade` points to `Order` twice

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

## Part 2: Keeping memory and database in step

**Problem:** book changed in memory, then DB saved → save fails → memory says traded, DB says not

**Fix**
| Change | Why |
|---|---|
| Save fails → rebuild book from DB (`loadBook`) | DB is the truth |
| One order at a time per market (`inOrder`) | Rebuild can't wipe another order mid-way |
| Order saved inside the transaction, id from `randomUUID` | Failure leaves no half-saved order |

**New order flow** (`POST /orders`)
1. **Wait for its turn** → `inOrder(market, ...)`
2. **Make an id** → `randomUUID()`
3. **Match in memory** → `place()` → fills
4. **One transaction** → create order + each trade + `filledQty` on both orders
5. **Save failed?** → `loadBook(market)` → error 500
6. **Reply** → saved order + fills

**Cancel flow** (`DELETE /orders/:id`)
1. **Find your order**
2. **Wait for its turn** → `inOrder`
3. **DB first** → `updateMany` where status open → `count` 0 = already filled → refuse
4. **Then memory** → remove from book

**`books.ts`**
- `getBook` → a market's book
- `loadBook` → rebuild a book from open orders (startup + undo)
- `inOrder` → queue: each task starts after the previous one finishes

**Why**
- Simple version first → learn matching. Then fix its weak spot
- `place()` didn't change → only the saving around it did
- `.catch(() => {})` in the queue → one failed order doesn't block the rest

**Problem left:** orders don't check balance → anyone can trade money they don't have
