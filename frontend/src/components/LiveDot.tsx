import { cn } from "@/lib/utils.ts";

export function LiveDot({ live, className }: { live: boolean; className?: string }) {
  return (
    <span className={cn("relative inline-flex size-1.5", className)} aria-hidden="true">
      {live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-up opacity-50" />}
      <span className={cn("relative inline-flex size-1.5 rounded-full", live ? "bg-up" : "bg-faint")} />
    </span>
  );
}
