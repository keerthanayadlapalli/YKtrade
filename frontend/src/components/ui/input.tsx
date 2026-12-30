import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils.ts";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-8 w-full rounded-md border border-line-strong bg-canvas px-2.5 text-[13px] text-fg placeholder:text-faint outline-none transition-colors focus:border-accent aria-[invalid=true]:border-down",
        className,
      )}
      {...props}
    />
  );
}

/** Input with a label on the left and a unit on the right, as on trading forms. */
export function FieldInput({
  label, suffix, invalid, className, ...props
}: ComponentProps<"input"> & { label: ReactNode; suffix?: ReactNode; invalid?: boolean }) {
  return (
    <label
      className={cn(
        "flex h-9 items-center gap-2 rounded-md border border-line-strong bg-canvas px-2.5 transition-colors focus-within:border-accent",
        invalid && "border-down focus-within:border-down",
        className,
      )}
    >
      <span className="shrink-0 text-xs text-muted">{label}</span>
      <input
        className="num min-w-0 flex-1 bg-transparent text-right text-[13px] text-fg outline-none placeholder:text-faint"
        aria-invalid={invalid || undefined}
        {...props}
      />
      {suffix && <span className="shrink-0 text-xs text-muted">{suffix}</span>}
    </label>
  );
}
