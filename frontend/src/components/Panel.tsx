import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils.ts";

export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("flex min-h-0 min-w-0 flex-col bg-panel", className)} {...props} />;
}

export function PanelHeader({ title, right, className, children }: {
  title?: ReactNode; right?: ReactNode; className?: string; children?: ReactNode;
}) {
  return (
    <header className={cn("flex h-9 shrink-0 items-center justify-between gap-2 border-b border-line px-3", className)}>
      {children ?? <h2 className="text-xs font-semibold text-fg">{title}</h2>}
      {right}
    </header>
  );
}
