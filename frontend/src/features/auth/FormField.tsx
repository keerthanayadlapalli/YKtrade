import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";

export function FormField({ label, error, id, ...props }: ComponentProps<"input"> & { label: string; error?: string; id: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-invalid={!!error || undefined} className="h-9" {...props} />
      {error && <p className="text-[11px] text-down">{error}</p>}
    </div>
  );
}
