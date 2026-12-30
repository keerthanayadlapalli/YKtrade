import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";

export function EmptyState({ icon: Icon, title, hint, action, className }: {
  icon: LucideIcon; title: string; hint?: ReactNode; action?: ReactNode; className?: string;
}) {
  return (
    <div className={cn("flex flex-1 flex-col items-center justify-center gap-1.5 px-4 py-8 text-center", className)}>
      <Icon className="mb-1 size-5 text-faint" strokeWidth={1.5} />
      <p className="text-xs font-medium text-fg-dim">{title}</p>
      {hint && <p className="max-w-64 text-[11px] text-muted">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, className }: { message: string; className?: string }) {
  return (
    <div className={cn("m-3 rounded-md border border-down/30 bg-down-dim px-3 py-2 text-[11px] text-down", className)}>
      {message}
    </div>
  );
}
