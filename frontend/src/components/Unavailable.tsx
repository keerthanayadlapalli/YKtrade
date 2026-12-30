import { Tooltip } from "@/components/ui/tooltip.tsx";
import { Badge } from "@/components/ui/badge.tsx";

/** Marks a feature the backend doesn't support yet, instead of faking it. */
export function Unavailable({ reason, label = "Soon" }: { reason: string; label?: string }) {
  return (
    <Tooltip content={reason}>
      <span tabIndex={0} className="cursor-help">
        <Badge>{label}</Badge>
      </span>
    </Tooltip>
  );
}
