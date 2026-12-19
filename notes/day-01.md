# Day 1: First API server

**Goal:** a server that lists markets and accepts orders.

## Built
- `backend/package.json`: project info, packages, `dev` and `check` scripts
- `backend/tsconfig.json`: rules for TypeScript's checker
- `backend/src/types.ts`: the shapes of `Market`, `Order` and `OrderSide`
- `backend/src/index.ts`: the server and its routes

| Route | Does |
|---|---|
| `GET /health` | Shows the server is alive |
| `GET /markets` | Lists all markets |
| `GET /markets/:symbol` | Returns one market, or 404 |
| `POST /orders` | Checks the input and saves an order (201), or 400 |
| `GET /orders` | Lists saved orders |

## Concepts
- **Client and server:** the client asks, the server decides and replies. Data is never touched directly.
- **Route** = method + path + function.
- **`req` / `res`:** what came in / how you reply.
- **`req.params`** is from the URL (`/markets/:symbol`). **`req.body`** is data sent with a POST.
- **Status codes:** 200 OK, 201 created, 400 bad input, 404 not found.
- **Middleware:** runs before routes. `express.json()` turns JSON text into `req.body`.
- **Route pattern:** get input → check it → do the work → reply.

## Decisions and why
- **TypeScript:** catches mistakes while writing. It does nothing while the server runs, so input still needs `if` checks.
- **Express:** small and simple, so it's easy to see what's happening.
- **`randomUUID()`:** unique IDs without keeping a counter.
- **`return` after an error reply:** stops the route from replying twice.
- **Orders kept in an array:** simple for now. They're lost on restart, which day 2 fixes with a database.

## Mistakes I hit
- `"type": "commonjs"` caused `Cannot use import statement` → changed it to `"module"`.
- `tsconfig.json` in the wrong folder → it belongs in `backend`.
- `Invoke-RestMethod` is PowerShell only → use `curl` in Git Bash.

## Commands
```bash
npm init -y               # create package.json
npm install express       # package the app needs to run
npm install -D typescript # needed only while developing
npm run dev               # start the server, restart on save
npm run check             # type-check
curl -X POST http://localhost:3000/orders -H "Content-Type: application/json" -d '{"market":"BTCUSDT","side":"buy","qty":2}'
```

## One line
A server receives a request, checks the input, does the work, and replies with data and a status code.
