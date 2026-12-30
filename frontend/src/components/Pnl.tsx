import { fmtSigned } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

export function pnlTone(n: number) {
  return n > 0 ? "text-up" : n < 0 ? "text-down" : "text-fg-dim";
}

export function Pnl({ value, className, suffix }: { value: number; className?: string; suffix?: string }) {
  return (
    <span className={cn("num", pnlTone(value), className)}>
      {fmtSigned(value)}
      {suffix}
    </span>
  );
}
