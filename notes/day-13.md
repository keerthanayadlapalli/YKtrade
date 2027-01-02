# Day 13: Liquidation

**Idea:** position almost out of margin → exchange closes it automatically → loss never bigger than margin

**Words**
- **Equity** → margin + unrealized PnL
- **Maintenance margin** → safety line = position size × `maintenanceRate`
- **Liquidation** → equity ≤ maintenance margin → position closed
- **Liquidation price** → price where equity = maintenance margin
- **Bad debt** → loss bigger than margin → exchange covers it

**Example:** long 0.01 BTC @48,000, 10× → margin 48 → liquidation price ≈ 43,417

**Schema** (2 migrations)
- `Market` → `maintenanceRate` (default 0.005 = 0.5%, per market)
- `Liquidation` → user, market, side, qty, entryPrice, markPrice, margin, returned, createdAt

**Liquidation price**
- Long → `(entry − margin ÷ qty) ÷ (1 − rate)` → below entry
- Short → `(entry + margin ÷ qty) ÷ (1 + rate)` → above entry
- Uses margin, not leverage → a position can mix orders with different leverage

**Files**
- `liquidation.ts` (pure, 5 tests) → `shouldLiquidate`, `liqPrice`
- `liquidator.ts` → `liquidate` (close one), `startLiquidator` (loop)

**Loop** (every second)
1. **Each market** → live mark price → none → skip
2. **Each position** → `shouldLiquidate`?
3. **Yes** → `inOrder(market, liquidate)`

**Close flow** (`liquidate`, one transaction)
1. **Read position again** → gone → stop
2. **Check again** → price bounced back → stop
3. **Left** → `max(margin + PnL, 0)`
4. **Delete position**
5. **Record** → `Liquidation` row (closed at mark, returned = left)
6. **Money** → balance + left, locked − margin

**Routes**
| Route | Does |
|---|---|
| `GET /positions` | Now also `liquidationPrice` |

**Why**
- No live price → skip → never liquidate on a guess
- Check outside queue, close inside → checking is cheap, only closes wait their turn
- Re-read + re-check inside → user may have closed it, or price moved back
- `Math.max(..., 0)` → user loses margin at most, never more
- Record in the same transaction → never a close without a record, or a record without a close
- `running` flag → slow check skips next tick, no pile-up
- `try/catch` → one failed check doesn't crash the server
- `finally` → flag always reset, or loop stops forever
- Exchange takes over the position → real exchanges use an insurance fund
- Reverse relations needed → Prisma wants both ends of a link
- Test trick → raise `maintenanceRate` to 0.2 → every 10× position liquidated

**Problem left:** the website asks the server every 1–2 s (polling) → slow and wasteful, and a liquidation only shows up on the next ask (WebSockets fix this)
