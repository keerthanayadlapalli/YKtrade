import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button.tsx";
import { FieldInput } from "@/components/ui/input.tsx";
import { Slider } from "@/components/ui/slider.tsx";
import { Tooltip } from "@/components/ui/tooltip.tsx";
import { Unavailable } from "@/components/Unavailable.tsx";
import { useBalance, useMarket, useMarkPrice, usePlaceOrder } from "@/hooks/queries.ts";
import { fmtPrice, fmtQty, fmtUsd, priceDecimals, splitSymbol } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { useTerminalStore } from "@/stores/terminal.ts";
import type { PlacedOrder, PlaceOrderInput, Side } from "@/types/api.ts";
import { ConfirmOrderDialog } from "./ConfirmOrderDialog.tsx";
import { makeOrderSchema, PRICE_BAND, type OrderFormValues } from "./schema.ts";

const SIZE_STEPS = [25, 50, 75, 100];

export function OrderEntry() {
  const symbol = useTerminalStore((s) => s.market);
  const side = useTerminalStore((s) => s.side);
  const setSide = useTerminalStore((s) => s.setSide);
  const picked = useTerminalStore((s) => s.pickedPrice);
  const market = useMarket(symbol);
  const maxLeverage = market?.maxLeverage ?? 1;
  const { price: mark } = useMarkPrice(symbol);
  const { data: balance } = useBalance();
  const available = balance?.balance ?? 0;
  const place = usePlaceOrder();
  const [pending, setPending] = useState<PlaceOrderInput | null>(null);
  const { base } = splitSymbol(symbol);
  const d = priceDecimals(symbol);

  const schema = useMemo(() => makeOrderSchema({ mark, maxLeverage, available }), [mark, maxLeverage, available]);
  const form = useForm<OrderFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { price: "", qty: "", leverage: Math.min(5, maxLeverage) },
    mode: "onTouched",
  });
  const { register, handleSubmit, setValue, watch, control, formState, reset } = form;
  const [priceStr, qtyStr, leverage] = watch(["price", "qty", "leverage"]);

  // New market: clear the form and keep leverage within its limit.
  useEffect(() => {
    reset({ price: "", qty: "", leverage: Math.min(5, maxLeverage) });
  }, [symbol, maxLeverage, reset]);

  // A price clicked in the order book fills the price field.
  useEffect(() => {
    if (picked) setValue("price", picked.value.toFixed(d), { shouldValidate: formState.isSubmitted });
  }, [picked, d, setValue, formState.isSubmitted]);

  const price = Number(priceStr);
  const qty = Number(qtyStr);
  const valid = price > 0 && qty > 0 && leverage >= 1;
  const value = valid ? price * qty : null;
  const margin = valid ? (price * qty) / leverage : null;

  function fillSize(pct: number) {
    const p = price > 0 ? price : mark;
    if (!p) return toast.error("Enter a price first");
    const step = symbol.startsWith("BTC") ? 1e4 : 1e3;
    const size = Math.floor(((available * (pct / 100) * leverage) / p) * step) / step;
    setValue("qty", size > 0 ? String(size) : "", { shouldValidate: true });
  }

  const submit = handleSubmit((v) => {
    setPending({ market: symbol, side, price: Number(v.price), qty: Number(v.qty), leverage: v.leverage });
  });

  function confirm() {
    if (!pending) return;
    place.mutate(pending, {
      onSuccess: (order) => {
        toast.success(orderTitle(order), { description: describeFills(order, base, d) });
        setValue("qty", "");
        setPending(null);
      },
      onError: (err) => {
        toast.error("Order rejected", { description: err.message });
        setPending(null);
      },
    });
  }

  const buy = side === "buy";

  return (
    <div className="flex flex-col gap-3 p-3">
      <SideToggle side={side} onChange={setSide} />

      <div className="flex items-center gap-3 text-xs">
        <span className="border-b-2 border-accent pb-1 font-medium text-fg">Limit</span>
        <span className="flex items-center gap-1 pb-1 text-faint">Market <Unavailable reason="Market orders aren't supported by the backend yet. Use a limit order at the best price instead." /></span>
        <span className="flex items-center gap-1 pb-1 text-faint">Stop <Unavailable reason="Stop and take-profit orders aren't implemented yet." /></span>
      </div>

      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted">Available</span>
        <span className="num text-fg">{balance ? `${fmtUsd(available)} USDT` : "—"}</span>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-2.5" noValidate>
        <div className="flex flex-col gap-1">
          <FieldInput
            label="Price"
            suffix="USDT"
            inputMode="decimal"
            placeholder={mark ? fmtPrice(mark, d).replace(/,/g, "") : "0.00"}
            invalid={!!formState.errors.price}
            {...register("price")}
          />
          <div className="flex items-center justify-between">
            <FieldError msg={formState.errors.price?.message} />
            {mark !== null && (
              <button type="button" className="ml-auto cursor-pointer text-[11px] text-accent hover:underline" onClick={() => setValue("price", mark.toFixed(d), { shouldValidate: true })}>
                Use mark
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <FieldInput label="Size" suffix={base} inputMode="decimal" placeholder="0.00" invalid={!!formState.errors.qty} {...register("qty")} />
          <div className="grid grid-cols-4 gap-1">
            {SIZE_STEPS.map((p) => (
              <button key={p} type="button" onClick={() => fillSize(p)} className="h-6 cursor-pointer rounded-sm border border-line text-[10px] text-muted transition-colors hover:border-line-strong hover:text-fg">
                {p}%
              </button>
            ))}
          </div>
          <FieldError msg={formState.errors.qty?.message} />
        </div>

        <Controller
          control={control}
          name="leverage"
          render={({ field }) => (
            <div className="flex flex-col gap-1.5 rounded-md border border-line p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted">Leverage</span>
                <div className="flex items-center gap-1">
                  <input
                    className="num h-6 w-10 rounded-sm border border-line-strong bg-canvas text-center text-xs text-fg outline-none focus:border-accent"
                    inputMode="numeric"
                    value={field.value}
                    onChange={(e) => field.onChange(Math.max(1, Math.min(maxLeverage, Math.round(Number(e.target.value) || 1))))}
                    aria-label="Leverage"
                  />
                  <span className="text-xs text-muted">×</span>
                </div>
              </div>
              <Slider min={1} max={maxLeverage} step={1} value={[field.value]} onValueChange={([v]) => field.onChange(v)} />
              <div className="num flex justify-between text-[10px] text-faint">
                <span>1×</span><span>{Math.round(maxLeverage / 2)}×</span><span>{maxLeverage}×</span>
              </div>
            </div>
          )}
        />

        <dl className="flex flex-col gap-1 text-[11px]">
          <Line k="Order value" v={value === null ? "—" : `${fmtUsd(value)} USDT`} />
          <Line k="Initial margin" v={margin === null ? "—" : `${fmtUsd(margin)} USDT`} hint="price × size ÷ leverage. Moved from available to locked when you place the order." strong />
          <Line k="Allowed price" v={mark === null ? "—" : `${fmtPrice(mark * (1 - PRICE_BAND), d)} – ${fmtPrice(mark * (1 + PRICE_BAND), d)}`} hint="The backend refuses limit prices more than 10% away from the mark price." />
          <div className="flex items-center justify-between">
            <dt className="text-muted">Est. liq. price</dt>
            <dd><Unavailable reason="Liquidation is being built in the backend (Day 13). Until then positions are never liquidated." /></dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Fees</dt>
            <dd><Unavailable label="None" reason="The backend doesn't charge trading fees yet." /></dd>
          </div>
        </dl>

        <Button type="submit" variant={buy ? "buy" : "sell"} size="lg" disabled={mark === null || place.isPending} className="mt-1">
          {mark === null ? "No live price" : `${buy ? "Buy / Long" : "Sell / Short"} ${base}`}
        </Button>
      </form>

      <ConfirmOrderDialog order={pending} mark={mark} pending={place.isPending} onConfirm={confirm} onClose={() => setPending(null)} />
    </div>
  );
}

function SideToggle({ side, onChange }: { side: Side; onChange: (s: Side) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-md bg-canvas p-0.5" role="tablist" aria-label="Order side">
      {(["buy", "sell"] as const).map((s) => (
        <button
          key={s}
          role="tab"
          aria-selected={side === s}
          onClick={() => onChange(s)}
          className={cn(
            "h-8 cursor-pointer rounded-[4px] text-xs font-semibold transition-colors",
            side === s ? (s === "buy" ? "bg-up text-[#04140d]" : "bg-down text-white") : "text-muted hover:text-fg",
          )}
        >
          {s === "buy" ? "Buy / Long" : "Sell / Short"}
        </button>
      ))}
    </div>
  );
}

function Line({ k, v, hint, strong }: { k: string; v: string; hint?: string; strong?: boolean }) {
  const label = <dt className={cn("text-muted", hint && "cursor-help underline decoration-dotted decoration-faint underline-offset-2")}>{k}</dt>;
  return (
    <div className="flex items-center justify-between gap-2">
      {hint ? <Tooltip content={hint}>{label}</Tooltip> : label}
      <dd className={cn("num text-right", strong ? "text-fg" : "text-fg-dim")}>{v}</dd>
    </div>
  );
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-[11px] leading-tight text-down">{msg}</p> : null;
}

function orderTitle(o: PlacedOrder): string {
  if (o.fills.length === 0) return "Order placed";
  return o.status === "filled" ? "Order filled" : "Order partly filled";
}

function describeFills(o: PlacedOrder, base: string, d: number): string {
  if (o.fills.length === 0) return `Resting in the book: ${o.side} ${fmtQty(o.qty)} ${base} @ ${fmtPrice(o.price, d)}`;
  const traded = o.fills.map((f) => `${fmtQty(f.qty)} @ ${fmtPrice(f.price, d)}`).join(", ");
  const left = +(o.qty - o.filledQty).toFixed(8);
  return left > 0 ? `Traded ${traded}. ${fmtQty(left)} ${base} still waiting in the book.` : `Traded ${traded}.`;
}
