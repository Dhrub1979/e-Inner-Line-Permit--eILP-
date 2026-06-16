"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import {
  bulkApprovePermits,
  getPermit,
  getPermitStats,
  listPermits,
  reviewPermit,
  type PermitFilters,
} from "@/lib/api/permits";
import {
  PERMIT_STATUS_CONFIG,
  formatDate,
  formatDateTime,
  type PermitStatus,
} from "@/lib/permit-status";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ADMIN_ROLES = ["desk-officer", "supervisor", "dept-admin", "super-admin"];
const STATUS_FILTERS: PermitStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "POLICE_VERIFIED",
  "APPROVED",
  "ACTIVE",
  "REJECTED",
];

export default function AdminDashboardPage() {
  const { data: session, status: sessionStatus } = useSession();
  const token = session?.accessToken;
  const roles = session?.roles ?? [];
  const isAuthorized = roles.some((r) => ADMIN_ROLES.includes(r));
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<PermitFilters>({ page: 1, limit: 10 });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detailId, setDetailId] = useState<string | null>(null);
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);

  const statsQuery = useQuery({
    queryKey: ["permit-stats"],
    queryFn: () => getPermitStats(token),
    enabled: !!token && isAuthorized,
  });

  const listQuery = useQuery({
    queryKey: ["admin-permits", filters],
    queryFn: () => listPermits(filters, token),
    enabled: !!token && isAuthorized,
  });

  const detailQuery = useQuery({
    queryKey: ["permit", detailId],
    queryFn: () => getPermit(detailId as string, token),
    enabled: !!token && !!detailId,
  });

  const permits = useMemo(() => listQuery.data?.data ?? [], [listQuery.data]);
  const meta = listQuery.data?.meta;

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-permits"] }),
      queryClient.invalidateQueries({ queryKey: ["permit-stats"] }),
      queryClient.invalidateQueries({ queryKey: ["permit", detailId] }),
    ]);
  };

  const runReview = async (
    id: string,
    decision: "MARK_UNDER_REVIEW" | "APPROVE" | "REJECT",
  ) => {
    if (decision === "REJECT" && remarks.trim().length === 0) {
      toast.error("Please add remarks before rejecting.");
      return;
    }
    setBusy(true);
    try {
      await reviewPermit(id, decision, remarks || undefined, token);
      toast.success("Application updated.");
      setRemarks("");
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const runBulkApprove = async () => {
    if (selected.size === 0) return;
    setBusy(true);
    try {
      const res = await bulkApprovePermits(Array.from(selected), token);
      toast.success(`Approved ${res.approved} application(s).`);
      setSelected(new Set());
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bulk approve failed.");
    } finally {
      setBusy(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const statCards = [
    {
      label: "Today",
      value: statsQuery.data?.totalToday,
      icon: CalendarDays,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Pending Review",
      value: statsQuery.data?.pendingReview,
      icon: Clock,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "Approved",
      value: statsQuery.data?.approved,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Rejected",
      value: statsQuery.data?.rejected,
      icon: XCircle,
      color: "text-red-600 bg-red-50",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
            <ClipboardList className="h-5 w-5 text-[#D4AF37]" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
              Political Dept · Admin
            </p>
            <h1 className="text-lg font-semibold leading-none">
              Permit Review
            </h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {sessionStatus === "loading" ? (
          <div className="flex h-64 items-center justify-center text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
          </div>
        ) : !isAuthorized ? (
          <Card className="border-amber-200 bg-amber-50/60">
            <CardContent className="flex items-center gap-3 p-6 text-amber-800">
              <ShieldAlert className="h-5 w-5" />
              You need an official role (desk-officer / supervisor / dept-admin)
              to access this page.
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {statCards.map(({ label, value, icon: Icon, color }) => (
                <Card key={label} className="border-white/60 bg-white/80 shadow-sm">
                  <CardContent className="flex items-center justify-between p-5">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        {label}
                      </p>
                      <p className="text-3xl font-bold text-[#001f3f]">
                        {value ?? "—"}
                      </p>
                    </div>
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Table + filters */}
              <Card className="border-white/60 bg-white/80 shadow-xl lg:col-span-2">
                <CardHeader className="gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <CardTitle className="text-[#001f3f]">Applications</CardTitle>
                    {selected.size > 0 && (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={runBulkApprove}
                        className="gap-2"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve {selected.size}
                      </Button>
                    )}
                  </div>
                  {/* Filters */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Select
                      value={filters.status ?? "ALL"}
                      onValueChange={(v) =>
                        setFilters((f) => ({
                          ...f,
                          status: v === "ALL" ? undefined : (v as PermitStatus),
                          page: 1,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All statuses</SelectItem>
                        {STATUS_FILTERS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {PERMIT_STATUS_CONFIG[s].label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="Nationality"
                      value={filters.nationality ?? ""}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          nationality: e.target.value || undefined,
                          page: 1,
                        }))
                      }
                    />
                    <Input
                      type="date"
                      value={filters.fromDate ?? ""}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          fromDate: e.target.value || undefined,
                          page: 1,
                        }))
                      }
                    />
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {listQuery.isLoading ? (
                    <div className="flex h-40 items-center justify-center text-muted-foreground">
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
                    </div>
                  ) : permits.length === 0 ? (
                    <p className="p-8 text-center text-sm text-muted-foreground">
                      No applications match the filters.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-y border-border bg-slate-50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                            <th className="px-3 py-3" />
                            <th className="px-3 py-3 font-medium">Ref</th>
                            <th className="px-3 py-3 font-medium">Applicant</th>
                            <th className="hidden px-3 py-3 font-medium md:table-cell">
                              Gate
                            </th>
                            <th className="px-3 py-3 font-medium">Status</th>
                            <th className="hidden px-3 py-3 font-medium lg:table-cell">
                              Submitted
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {permits.map((p) => (
                            <tr
                              key={p.id}
                              onClick={() => setDetailId(p.id)}
                              className={[
                                "cursor-pointer border-b border-border/60 transition-colors",
                                detailId === p.id
                                  ? "bg-[#D4AF37]/10"
                                  : "hover:bg-slate-50",
                              ].join(" ")}
                            >
                              <td className="px-3 py-3">
                                <input
                                  type="checkbox"
                                  checked={selected.has(p.id)}
                                  onChange={() => toggleSelect(p.id)}
                                  onClick={(e) => e.stopPropagation()}
                                  className="h-4 w-4 accent-[#001f3f]"
                                  aria-label={`Select ${p.applicantName}`}
                                />
                              </td>
                              <td className="px-3 py-3 font-mono text-xs font-medium text-[#001f3f]">
                                {p.id.slice(0, 8).toUpperCase()}
                              </td>
                              <td className="px-3 py-3">
                                <span className="flex items-center gap-1.5 font-medium text-[#001f3f]">
                                  {p.applicantName}
                                  {p.watchlistHit && (
                                    <AlertTriangle className="h-3.5 w-3.5 text-red-600" />
                                  )}
                                </span>
                              </td>
                              <td className="hidden px-3 py-3 md:table-cell">
                                {p.travelDetails.entryGate}
                              </td>
                              <td className="px-3 py-3">
                                <StatusBadge status={p.status} />
                              </td>
                              <td className="hidden px-3 py-3 lg:table-cell">
                                {formatDate(p.createdAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {meta && meta.totalPages > 1 && (
                    <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm">
                      <span className="text-muted-foreground">
                        Page {meta.page} of {meta.totalPages} · {meta.total} total
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={(filters.page ?? 1) <= 1}
                          onClick={() =>
                            setFilters((f) => ({
                              ...f,
                              page: Math.max(1, (f.page ?? 1) - 1),
                            }))
                          }
                        >
                          Prev
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={(filters.page ?? 1) >= meta.totalPages}
                          onClick={() =>
                            setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))
                          }
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Detail + actions */}
              <Card className="border-white/60 bg-white/80 shadow-xl lg:col-span-1">
                <CardHeader>
                  <CardTitle className="text-[#001f3f]">Application Detail</CardTitle>
                  <CardDescription>
                    {detailQuery.data
                      ? `Ref ${detailQuery.data.id.slice(0, 8).toUpperCase()}`
                      : "Select a row to review"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!detailId ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      No application selected.
                    </p>
                  ) : detailQuery.isLoading || !detailQuery.data ? (
                    <div className="flex h-40 items-center justify-center text-muted-foreground">
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#001f3f]">
                          {detailQuery.data.applicantName}
                        </span>
                        <StatusBadge status={detailQuery.data.status} />
                      </div>
                      {detailQuery.data.watchlistHit && (
                        <div className="flex items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                          <AlertTriangle className="h-4 w-4" /> Watchlist match
                          (CCTNS)
                        </div>
                      )}
                      <dl className="space-y-1.5 text-sm">
                        <Row label="Nationality" value={detailQuery.data.nationality} />
                        <Row label="Aadhaar" value={`•••• ${detailQuery.data.aadhaarLast4}`} />
                        <Row label="Purpose" value={detailQuery.data.travelDetails.purpose} />
                        <Row label="Gate" value={detailQuery.data.travelDetails.entryGate} />
                        <Row label="Entry" value={formatDate(detailQuery.data.travelDetails.entryDate)} />
                        <Row label="Sponsor" value={detailQuery.data.sponsorDetails.sponsorName} />
                        <Row label="Submitted" value={formatDateTime(detailQuery.data.createdAt)} />
                      </dl>

                      <Textarea
                        placeholder="Remarks (required to reject)"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                      />
                      <div className="grid grid-cols-1 gap-2">
                        <Button
                          variant="secondary"
                          disabled={busy}
                          onClick={() =>
                            runReview(detailQuery.data!.id, "MARK_UNDER_REVIEW")
                          }
                          className="gap-2"
                        >
                          <Clock className="h-4 w-4" /> Send for Police Verification
                        </Button>
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            disabled={busy}
                            onClick={() =>
                              runReview(detailQuery.data!.id, "APPROVE")
                            }
                            className="gap-2 bg-emerald-600 hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-4 w-4" /> Approve
                          </Button>
                          <Button
                            disabled={busy}
                            variant="destructive"
                            onClick={() =>
                              runReview(detailQuery.data!.id, "REJECT")
                            }
                            className="gap-2"
                          >
                            <XCircle className="h-4 w-4" /> Reject
                          </Button>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 py-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-[#001f3f]">{value}</dd>
    </div>
  );
}
