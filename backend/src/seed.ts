import { prisma } from "./db.ts";

const markets = [
  { symbol: "BTCUSDT", name: "Bitcoin", maxLeverage: 20 },
  { symbol: "ETHUSDT", name: "Ethereum", maxLeverage: 10 },
];

for (const market of markets) {
  await prisma.market.upsert({
    where: { symbol: market.symbol },
    update: market,
    create: market,
  });
}

console.log("Markets added");
await prisma.$disconnect();