import {
  CheckCircle2,
  Clock,
  FileEdit,
  Send,
  XCircle,
  type LucideIcon,
} from "lucide-react";

export type PermitStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED";

export interface StatusHistoryEntry {
  status: PermitStatus;
  timestamp: string;
  note?: string;
}

interface StatusConfig {
  label: string;
  icon: LucideIcon;
  /** Badge classes (background + text + ring). */
  badge: string;
  /** Solid dot/marker background (used in the timeline). */
  dot: string;
}

export const PERMIT_STATUS_CONFIG: Record<PermitStatus, StatusConfig> = {
  DRAFT: {
    label: "Draft",
    icon: FileEdit,
    badge: "bg-slate-100 text-slate-700 ring-slate-500/20",
    dot: "bg-slate-400",
  },
  SUBMITTED: {
    label: "Submitted",
    icon: Send,
    badge: "bg-blue-50 text-blue-700 ring-blue-600/20",
    dot: "bg-blue-500",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    icon: Clock,
    badge: "bg-amber-50 text-amber-800 ring-amber-600/30",
    dot: "bg-[#D4AF37]",
  },
  APPROVED: {
    label: "Approved",
    icon: CheckCircle2,
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
  },
  REJECTED: {
    label: "Rejected",
    icon: XCircle,
    badge: "bg-red-50 text-red-700 ring-red-600/20",
    dot: "bg-red-500",
  },
};

export interface TimelineStage {
  status: PermitStatus;
  reached: boolean;
  current: boolean;
  timestamp?: string;
}

/** Build the canonical 3-stage tracker from a permit's status history. */
export function buildTimeline(
  history: StatusHistoryEntry[],
  current: PermitStatus,
): TimelineStage[] {
  const reached = new Map(history.map((h) => [h.status, h.timestamp]));
  const order: PermitStatus[] =
    current === "REJECTED"
      ? ["SUBMITTED", "UNDER_REVIEW", "REJECTED"]
      : ["SUBMITTED", "UNDER_REVIEW", "APPROVED"];
  return order.map((status) => ({
    status,
    reached: reached.has(status),
    current: status === current,
    timestamp: reached.get(status),
  }));
}

export function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
}
