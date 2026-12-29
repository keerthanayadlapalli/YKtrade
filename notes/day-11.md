# Day 11: Positions

**Idea:** order = what you want, position = what you actually hold after fills

**Words**
- **Long** → bought, profit when price goes up
- **Short** → sold, profit when price goes down
- **Entry price** → average price you got in at
- **Realized PnL** → profit/loss already added to balance (on close)
- **Unrealized PnL** → profit/loss on paper, changes with price
- **Mark price** → price used to value a position (for now: last trade)

**Rules**
- One position per user per market → long, short or flat
- Each fill updates two positions → maker's and taker's

| You hold | Fill | Result |
|---|---|---|
| Nothing / same side | Buy while long | **Grow** → qty adds, entry = average |
| Opposite, smaller | Sell 2 while long 5 | **Shrink** → PnL on 2, part of margin back |
| Opposite, bigger | Sell 7 while long 5 | **Flip** → close 5, short 2 |

Average entry: long 2 @100 + buy 2 @110 → long 4 @105

**Schema** (1 migration)
- `Position` → user, market, side, qty, entryPrice, margin
- `@@unique([userId, marketSymbol])` → one position per user per market

**Where the money sits**
- Open order → margin in `locked`
- Filled → stays in `locked`, now backs the position
- Closed → margin + PnL back to `balance`

**`applyFill(position, fill)`** (in `positions.ts`, pure, 6 tests)
- Returns → new position (null = flat), `realizedPnl`, `released`
- Fill margin = `fill qty × order price ÷ leverage` → same rate the order locked at
- Shrink frees two margins → position's part + the closing order's own lock

**Fill flow** (inside the order transaction, for maker and taker)
1. **`addFill`** → update order, return it
2. **Read position** → `findUnique` by `userId_marketSymbol`
3. **`applyFill`** → new position + money back
4. **Save** → `upsert`, or `delete` if flat
5. **Move money** → balance + released + realizedPnl, locked − released

**Routes**
| Route | Does |
|---|---|
| `GET /positions` | Your positions with mark price and unrealized PnL |

**Why**
- Pure function first → maths tested without a database
- `direction()` → orders say buy/sell, `pnl()` says long/short
- `upsert` → one call for open and grow
- Margin uses order price, not fill price → locked never leaks or goes negative
- Inside the same transaction → fail = positions roll back too
- Tested open, close, flip → total money stays the same

**Problem left:** big loss can push balance below zero → nothing closes a losing position in time (liquidation fixes this)
