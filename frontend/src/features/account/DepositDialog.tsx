import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog.tsx";
import { FieldInput } from "@/components/ui/input.tsx";
import { useDeposit } from "@/hooks/queries.ts";
import { fmtUsd } from "@/lib/format.ts";

const schema = z.object({
  amount: z.string().refine((s) => {
    const n = Number(s);
    return Number.isFinite(n) && n > 0 && n <= 100_000;
  }, "Enter an amount between 0 and 100,000"),
});

const PRESETS = [1_000, 5_000, 10_000, 50_000];

/** POST /deposit is a demo faucet: it adds test USDT, no real money moves. */
export function DepositDialog({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const deposit = useDeposit();
  const { register, handleSubmit, setValue, formState, reset } = useForm<{ amount: string }>({
    resolver: zodResolver(schema),
    defaultValues: { amount: "1000" },
  });

  const submit = handleSubmit(({ amount }) => {
    deposit.mutate(Number(amount), {
      onSuccess: (b) => {
        toast.success(`Added ${fmtUsd(Number(amount))} demo USDT`, { description: `Available balance: ${fmtUsd(b.balance)} USDT` });
        setOpen(false);
        reset();
      },
      onError: (err) => toast.error("Deposit failed", { description: err.message }),
    });
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogTitle className="flex items-center gap-2">
          <FlaskConical className="size-4 text-warn" /> Demo faucet
        </DialogTitle>
        <DialogDescription>
          Adds test USDT to your account so you can try trading. This is not a real deposit: no money moves and nothing can be withdrawn.
        </DialogDescription>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3" noValidate>
          <FieldInput label="Amount" suffix="USDT" inputMode="decimal" invalid={!!formState.errors.amount} autoFocus {...register("amount")} />
          {formState.errors.amount && <p className="-mt-1.5 text-[11px] text-down">{formState.errors.amount.message}</p>}
          <div className="grid grid-cols-4 gap-1">
            {PRESETS.map((p) => (
              <button key={p} type="button" onClick={() => setValue("amount", String(p), { shouldValidate: true })} className="num h-7 cursor-pointer rounded-sm border border-line text-[11px] text-muted hover:border-line-strong hover:text-fg">
                {p >= 1000 ? `${p / 1000}K` : p}
              </button>
            ))}
          </div>
          <Button variant="primary" size="lg" disabled={deposit.isPending}>{deposit.isPending ? "Adding…" : "Add demo funds"}</Button>
          <p className="text-center text-[10px] text-faint">Max 100,000 per request</p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
