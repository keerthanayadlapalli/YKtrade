# Day 10: Balances and margin locking

**Idea:** placing an order locks money → no money, no order

**Words**
- **Balance** → free money you can use
- **Locked** → money held for your open orders
- **Margin** → `price × qty ÷ leverage` (`initialMargin` from `trading.ts`)

**Schema** (1 migration)
- `User` → `balance`, `locked` (both default 0)
- `Order` → `leverage` (cancel needs it to unlock the right amount)

**Routes**
| Route | Does |
|---|---|
| `POST /deposit` | Body `{ amount }` → adds to balance (fake faucet, max 100000) |
| `GET /balance` | Shows `balance` and `locked` |
| `POST /orders` | Now needs `leverage` → locks margin first |
| `DELETE /orders/:id` | Now gives back margin for the unfilled part |

**New order flow** (`POST /orders`)
1. **Check leverage** → whole number, 1 to market's `maxLeverage`
2. **Wait for its turn** → `inOrder`
3. **Lock margin** → `updateMany` where `balance ≥ margin` → balance − margin, locked + margin
4. **Not enough?** → 400, book untouched
5. **Match + save** → `place()`, order, trades (same as Day 9)

**Cancel flow** (`DELETE /orders/:id`)
1. **Find your order**
2. **Wait for its turn** → `inOrder`
3. **One transaction** → re-read order, status open → cancelled, unlock `price × (qty − filledQty) ÷ leverage`
4. **Then memory** → remove from book

**Why**
- Two fields, not one → free money is just `balance`, no adding up open orders
- `increment` / `decrement` → the database does the maths, two requests at once can't overwrite each other
- `balance: { gte: margin }` in `updateMany` → check and subtract in one step, can't spend the same money twice
- Lock before `place()` → an order without money never reaches the book
- Re-read the order on cancel → it may have filled while waiting in the queue
- Unlock only the unfilled part → filled part's margin now backs a position
- After every migration → `npx prisma generate` (Prisma 7 doesn't do it automatically)
- Old orders cleared → they were placed before locking, cancelling them would create free money

**Problem left:** fills keep their margin in `locked`, but nothing records what you now hold → no positions, no PnL
