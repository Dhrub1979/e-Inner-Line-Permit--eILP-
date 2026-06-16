"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  Inbox,
  LayoutGrid,
  Loader2,
  Plus,
  Route,
} from "lucide-react";
import {
  getMyApplications,
  getPermit,
  type PermitSummary,
} from "@/lib/api/permits";
import { formatDate } from "@/lib/permit-status";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { PermitTimeline } from "@/components/dashboard/permit-timeline";
import { PermitQrCard } from "@/components/permit/permit-qr-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const PAGE_SIZE = 10;

export default function CitizenDashboardPage() {
  const { data: session } = useSession();
  const token = session?.accessToken;

  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const applicationsQuery = useQuery({
    queryKey: ["my-applications", page],
    queryFn: () => getMyApplications(token, page, PAGE_SIZE),
    enabled: !!token,
  });

  const permits = useMemo(
    () => applicationsQuery.data?.data ?? [],
    [applicationsQuery.data],
  );
  const meta = applicationsQuery.data?.meta;

  // Auto-select the first application so the tracker always shows something.
  useEffect(() => {
    if (!selectedId && permits.length > 0) {
      setSelectedId(permits[0].id);
    }
  }, [permits, selectedId]);

  const detailQuery = useQuery({
    queryKey: ["permit", selectedId],
    queryFn: () => getPermit(selectedId as string, token),
    enabled: !!token && !!selectedId,
  });

  const columns = useMemo<ColumnDef<PermitSummary>[]>(
    () => [
      {
        accessorKey: "id",
        header: "Reference",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-medium text-[#001f3f]">
            {row.original.id.slice(0, 8).toUpperCase()}
          </span>
        ),
      },
      {
        id: "purpose",
        header: "Purpose",
        accessorFn: (r) => r.travelDetails.purpose,
        cell: (info) => info.getValue<string>(),
        meta: { className: "hidden sm:table-cell" },
      },
      {
        id: "entryGate",
        header: "Entry Gate",
        accessorFn: (r) => r.travelDetails.entryGate,
        cell: (info) => info.getValue<string>(),
        meta: { className: "hidden lg:table-cell" },
      },
      {
        accessorKey: "createdAt",
        header: "Submitted",
        cell: ({ row }) => formatDate(row.original.createdAt),
        meta: { className: "hidden md:table-cell" },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
    ],
    [],
  );

  const table = useReactTable({
    data: permits,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      {/* Header */}
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
              <LayoutGrid className="h-5 w-5 text-[#D4AF37]" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
                Permit Hub
              </p>
              <h1 className="text-lg font-semibold leading-none">
                My Applications
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="gap-2 text-white hover:bg-white/10 hover:text-white"
            >
              <Link href="/dashboard">
                <LayoutGrid className="h-4 w-4" />
                All Modules
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm" className="gap-2">
              <Link href="/apply">
                <Plus className="h-4 w-4" />
                Apply New Permit
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {!token || applicationsQuery.isLoading ? (
          <div className="flex h-64 items-center justify-center text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading your
            applications…
          </div>
        ) : applicationsQuery.isError ? (
          <Card className="border-red-200 bg-red-50/60">
            <CardContent className="p-6 text-sm text-red-700">
              Could not load your applications. Is the API running?
            </CardContent>
          </Card>
        ) : permits.length === 0 ? (
          <Card className="border-white/60 bg-white/80 shadow-xl backdrop-blur-sm">
            <CardContent className="flex flex-col items-center gap-4 p-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#001f3f]/5 text-[#001f3f]">
                <Inbox className="h-7 w-7" />
              </div>
              <div>
                <p className="text-lg font-semibold text-[#001f3f]">
                  No applications yet
                </p>
                <p className="text-sm text-muted-foreground">
                  Start your first Inner Line Permit application.
                </p>
              </div>
              <Button asChild className="gap-2">
                <Link href="/apply">
                  <Plus className="h-4 w-4" /> Apply New Permit
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Table */}
            <Card className="order-2 border-white/60 bg-white/80 shadow-xl backdrop-blur-sm lg:order-1 lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-[#001f3f]">Applications</CardTitle>
                <CardDescription>
                  Select a row to view its status tracker.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <tr
                          key={headerGroup.id}
                          className="border-y border-border bg-slate-50 text-left text-xs uppercase tracking-wide text-muted-foreground"
                        >
                          {headerGroup.headers.map((header) => {
                            const className = (
                              header.column.columnDef.meta as
                                | { className?: string }
                                | undefined
                            )?.className;
                            return (
                              <th
                                key={header.id}
                                className={["px-4 py-3 font-medium", className]
                                  .filter(Boolean)
                                  .join(" ")}
                              >
                                {flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                              </th>
                            );
                          })}
                        </tr>
                      ))}
                    </thead>
                    <tbody>
                      {table.getRowModel().rows.map((row) => {
                        const isSelected = row.original.id === selectedId;
                        return (
                          <tr
                            key={row.id}
                            onClick={() => setSelectedId(row.original.id)}
                            className={[
                              "cursor-pointer border-b border-border/60 transition-colors",
                              isSelected
                                ? "bg-[#D4AF37]/10"
                                : "hover:bg-slate-50",
                            ].join(" ")}
                          >
                            {row.getVisibleCells().map((cell) => {
                              const className = (
                                cell.column.columnDef.meta as
                                  | { className?: string }
                                  | undefined
                              )?.className;
                              return (
                                <td
                                  key={cell.id}
                                  className={["px-4 py-3", className]
                                    .filter(Boolean)
                                    .join(" ")}
                                >
                                  {flexRender(
                                    cell.column.columnDef.cell,
                                    cell.getContext(),
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {meta && meta.totalPages > 1 && (
                  <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm">
                    <span className="text-muted-foreground">
                      Page {meta.page} of {meta.totalPages} · {meta.total} total
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft className="h-4 w-4" /> Prev
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1"
                        disabled={page >= meta.totalPages}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tracker */}
            <Card className="order-1 border-white/60 bg-white/80 shadow-xl backdrop-blur-sm lg:order-2 lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                  <Route className="h-5 w-5 text-[#D4AF37]" />
                  Status Tracker
                </CardTitle>
                <CardDescription>
                  {detailQuery.data
                    ? `Ref ${detailQuery.data.id.slice(0, 8).toUpperCase()} · ${detailQuery.data.travelDetails.purpose}`
                    : "Select an application"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {detailQuery.isLoading ? (
                  <div className="flex h-40 items-center justify-center text-muted-foreground">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
                  </div>
                ) : detailQuery.data ? (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-[#001f3f]">
                        {detailQuery.data.applicantName}
                      </span>
                      <StatusBadge status={detailQuery.data.status} />
                    </div>
                    <PermitTimeline
                      history={detailQuery.data.statusHistory}
                      status={detailQuery.data.status}
                    />
                    {(detailQuery.data.status === "APPROVED" ||
                      detailQuery.data.status === "ACTIVE") && (
                      <PermitQrCard permit={detailQuery.data} />
                    )}
                  </div>
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No application selected.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
