"use client";

import {
  PERMIT_STATUS_CONFIG,
  buildTimeline,
  formatDateTime,
  type PermitStatus,
  type StatusHistoryEntry,
} from "@/lib/permit-status";
import { cn } from "@/lib/utils";

/**
 * Responsive vertical status tracker. Reached stages are color-coded (blue →
 * gold → green / crimson); the current Approved stage pulses.
 */
export function PermitTimeline({
  history,
  status,
}: {
  history: StatusHistoryEntry[];
  status: PermitStatus;
}) {
  const stages = buildTimeline(history, status);

  return (
    <ol className="relative">
      {stages.map((stage, index) => {
        const config = PERMIT_STATUS_CONFIG[stage.status];
        const Icon = config.icon;
        const isLast = index === stages.length - 1;
        const next = stages[index + 1];
        const nextReached = !isLast && next.reached;

        return (
          <li key={stage.status} className="relative flex gap-4 pb-6 last:pb-0">
            {!isLast && (
              <span
                aria-hidden
                className={cn(
                  "absolute left-4 top-9 -ml-px h-[calc(100%-1.5rem)] w-0.5",
                  nextReached
                    ? PERMIT_STATUS_CONFIG[next.status].dot
                    : "bg-slate-200",
                )}
              />
            )}
            <span
              className={cn(
                "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white",
                stage.reached
                  ? cn(config.dot, "text-white")
                  : "bg-slate-200 text-slate-400",
                stage.current &&
                  stage.status === "APPROVED" &&
                  "animate-pulse",
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="pt-0.5">
              <p
                className={cn(
                  "text-sm font-semibold",
                  stage.reached ? "text-[#001f3f]" : "text-muted-foreground",
                )}
              >
                {config.label}
                {stage.current && (
                  <span className="ml-2 text-xs font-normal text-[#D4AF37]">
                    • current
                  </span>
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {stage.timestamp ? formatDateTime(stage.timestamp) : "Pending"}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
