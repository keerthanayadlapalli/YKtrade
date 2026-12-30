import { z } from "zod";

export type OrderContext = { mark: number | null; maxLeverage: number; available: number };

export const PRICE_BAND = 0.1; // the backend refuses prices more than 10% from the mark

export type OrderFormValues = { price: string; qty: string; leverage: number };

/** Mirrors the backend's checks so problems show before the order is sent. */
export function makeOrderSchema(ctx: OrderContext) {
  return z
    .object({ price: z.string(), qty: z.string(), leverage: z.number() })
    .superRefine((v, c) => {
      const price = Number(v.price);
      const qty = Number(v.qty);

      if (v.price.trim() === "" || !Number.isFinite(price) || price <= 0) {
        c.addIssue({ code: "custom", path: ["price"], message: "Enter a price above 0" });
      } else if (ctx.mark === null) {
        c.addIssue({ code: "custom", path: ["price"], message: "No live mark price. Orders are paused until it's back" });
      } else if (Math.abs(price - ctx.mark) / ctx.mark > PRICE_BAND) {
        c.addIssue({
          code: "custom", path: ["price"],
          message: `Must be within 10% of mark: ${(ctx.mark * (1 - PRICE_BAND)).toFixed(2)} – ${(ctx.mark * (1 + PRICE_BAND)).toFixed(2)}`,
        });
      }

      if (v.qty.trim() === "" || !Number.isFinite(qty) || qty <= 0) {
        c.addIssue({ code: "custom", path: ["qty"], message: "Enter a size above 0" });
      }

      if (!Number.isInteger(v.leverage) || v.leverage < 1 || v.leverage > ctx.maxLeverage) {
        c.addIssue({ code: "custom", path: ["leverage"], message: `Leverage must be 1–${ctx.maxLeverage}×` });
      }

      if (price > 0 && qty > 0 && v.leverage >= 1) {
        const margin = (price * qty) / v.leverage;
        if (margin > ctx.available + 1e-9) {
          c.addIssue({ code: "custom", path: ["qty"], message: `Not enough available balance: needs ${margin.toFixed(2)} USDT margin` });
        }
      }
    });
}
