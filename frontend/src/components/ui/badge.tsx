import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils.ts";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-sm px-1.5 py-px text-[10px] font-medium uppercase tracking-wide", {
  variants: {
    tone: {
      neutral: "bg-raised text-muted",
      up: "bg-up-dim text-up",
      down: "bg-down-dim text-down",
      accent: "bg-accent-dim text-accent",
      warn: "bg-warn/15 text-warn",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...props }: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
