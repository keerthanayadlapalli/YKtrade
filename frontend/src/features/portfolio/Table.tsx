import type { ComponentProps } from "react";
import { cn } from "@/lib/utils.ts";

export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className={cn("w-full min-w-[720px] border-collapse text-xs", className)} {...props} />
    </div>
  );
}

export function Th({ right, className, ...props }: ComponentProps<"th"> & { right?: boolean }) {
  return (
    <th
      className={cn("sticky top-0 z-[1] whitespace-nowrap border-b border-line bg-panel px-3 py-2 text-[11px] font-normal text-muted", right ? "text-right" : "text-left", className)}
      {...props}
    />
  );
}

export function Td({ right, className, ...props }: ComponentProps<"td"> & { right?: boolean }) {
  return <td className={cn("whitespace-nowrap border-b border-line/60 px-3 py-2 text-fg", right && "text-right", className)} {...props} />;
}
