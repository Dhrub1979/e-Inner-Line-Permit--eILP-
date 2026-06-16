"use client";

import { PERMIT_STATUS_CONFIG, type PermitStatus } from "@/lib/permit-status";
import { cn } from "@/lib/utils";

/** Color-coded permit status pill (pulses gently when Approved). */
export function StatusBadge({
  status,
  className,
}: {
  status: PermitStatus;
  className?: string;
}) {
  const config = PERMIT_STATUS_CONFIG[status];
  const Icon = config.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
        config.badge,
        status === "APPROVED" && "animate-pulse",
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {config.label}
    </span>
  );
}
