import { prisma } from "./db.ts";
import { inOrder } from "./books.ts";
import { getPrice } from "./prices.ts";
import { direction } from "./positions.ts";
import { pnl } from "./trading.ts";
import { shouldLiquidate } from "./liquidation.ts";
async function liquidate(positionId: string, rate: number) {
  return prisma.$transaction(async (tx) => {
    const p = await tx.position.findUnique({ where: { id: positionId } });
    if (!p) return;

    const mark = getPrice(p.marketSymbol);
    if (mark === undefined || !shouldLiquidate(p, mark, rate)) return;

    const loss = pnl(direction(p.side), p.qty, p.entryPrice, mark);
    const left = Math.max(p.margin + loss, 0);

    await tx.position.delete({ where: { id: p.id } });
    await tx.liquidation.create({
      data: {
        userId: p.userId,
        marketSymbol: p.marketSymbol,
        side: p.side,
        qty: p.qty,
        entryPrice: p.entryPrice,
        markPrice: mark,
        margin: p.margin,
        returned: left,
      },
    });
    await tx.user.update({
      where: { id: p.userId },
      data: { balance: { increment: left }, locked: { decrement: p.margin } },
    });
    console.log(`Liquidated ${p.side} ${p.qty} ${p.marketSymbol} @ ${mark.toFixed(2)}, returned ${left.toFixed(2)}`);
  });
}
let running = false;

export function startLiquidator() {
  setInterval(async () => {
    if (running) return;
    running = true;
    try {
      for (const market of await prisma.market.findMany()) {
        const mark = getPrice(market.symbol);
        if (mark === undefined) continue;

        const positions = await prisma.position.findMany({ where: { marketSymbol: market.symbol } });
        for (const p of positions) {
          if (shouldLiquidate(p, mark, market.maintenanceRate)) {
            await inOrder(market.symbol, () => liquidate(p.id, market.maintenanceRate));
          }
        }
      }
    } catch (err) {
      console.error("Liquidation check failed:", err);
    } finally {
      running = false;
    }
  }, 1000);
}   