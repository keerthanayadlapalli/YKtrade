import express from "express";
import { prisma } from "./db.ts";

const app = express();
const PORT = 3000;

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// new routes go here
app.get("/markets", async (req, res) => {
  const markets = await prisma.market.findMany();
  res.json(markets);
});

app.get("/markets/:symbol", async (req, res) => {
  const market = await prisma.market.findUnique({
    where: { symbol: req.params.symbol },
  });

  if (!market) {
    res.status(404).json({ error: "Market not found" });
    return;
  }

  res.json(market);
});
app.post("/orders", async (req, res) => {
  const { market, side, qty } = req.body ?? {};

  if (typeof market !== "string") {
    res.status(400).json({ error: "market is required" });
    return;
  }
  const found = await prisma.market.findUnique({ where: { symbol: market } });
  if (!found) {
    res.status(400).json({ error: "Unknown market" });
    return;
  }
  if (side !== "buy" && side !== "sell") {
    res.status(400).json({ error: "side must be buy or sell" });
    return;
  }
  if (typeof qty !== "number" || qty <= 0) {
    res.status(400).json({ error: "qty must be a positive number" });
    return;
  }

  const order = await prisma.order.create({
    data: { marketSymbol: market, side, qty },
  });
  res.status(201).json(order);
});

app.get("/orders", async (req, res) => {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
  });
  res.json(orders);
});
app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});