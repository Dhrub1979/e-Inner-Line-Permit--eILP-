"use client";

import { useMemo } from "react";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  Clock,
  LogIn,
  LogOut,
  Radar,
  RadioTower,
  ShieldAlert,
} from "lucide-react";
import {
  getApplicationsByDay,
  getAnalyticsOverstays,
  getRecentEvents,
  getStatusBreakdown,
  getSummary,
} from "@/lib/api/analytics";
import { GATES } from "@/lib/gates";
import { PERMIT_STATUS_CONFIG, type PermitStatus } from "@/lib/permit-status";
import { GateMap } from "@/components/dashboard/gate-map";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const ADMIN_ROLES = ["desk-officer", "supervisor", "dept-admin", "super-admin"];

const STATUS_HEX: Record<PermitStatus, string> = {
  DRAFT: "#94a3b8",
  SUBMITTED: "#3b82f6",
  UNDER_REVIEW: "#D4AF37",
  POLICE_VERIFIED: "#6366f1",
  APPROVED: "#10b981",
  ACTIVE: "#16a34a",
  REJECTED: "#ef4444",
};

export default function CommandCentrePage() {
  const { data: session } = useSession();
  const token = session?.accessToken;
  const authorized = (session?.roles ?? []).some((r) => ADMIN_ROLES.includes(r));

  const summary = useQuery({
    queryKey: ["cc-summary"],
    queryFn: () => getSummary(token),
    enabled: !!token && authorized,
  });
  const byDay = useQuery({
    queryKey: ["cc-byday"],
    queryFn: () => getApplicationsByDay(token, 30),
    enabled: !!token && authorized,
  });
  const statuses = useQuery({
    queryKey: ["cc-status"],
    queryFn: () => getStatusBreakdown(token),
    enabled: !!token && authorized,
  });
  const overstays = useQuery({
    queryKey: ["cc-overstays"],
    queryFn: () => getAnalyticsOverstays(token),
    enabled: !!token && authorized,
  });
  const events = useQuery({
    queryKey: ["cc-events"],
    queryFn: () => getRecentEvents(token, 8),
    enabled: !!token && authorized,
  });

  const gatesOnline = useMemo(
    () => GATES.filter((g) => g.status === "online").length,
    [],
  );
  const statusData = useMemo(
    () =>
      (statuses.data ?? []).map((s) => ({
        ...s,
        color: STATUS_HEX[s.label as PermitStatus] ?? "#94a3b8",
      })),
    [statuses.data],
  );

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <Card className="max-w-md border-amber-200 bg-amber-50/60">
          <CardContent className="flex items-center gap-3 p-6 text-amber-800">
            <ShieldAlert className="h-5 w-5" /> Officials only — command centre
            access requires a department role.
          </CardContent>
        </Card>
      </div>
    );
  }

  const kpis = [
    {
      label: "Active Permits Today",
      value: summary.data?.activeToday,
      icon: Activity,
      grad: "from-blue-500 to-blue-600",
    },
    {
      label: "Gates Online",
      value: `${gatesOnline}/${GATES.length}`,
      icon: RadioTower,
      grad: "from-emerald-500 to-emerald-600",
    },
    {
      label: "Overstay Alerts",
      value: summary.data?.overstays,
      icon: AlertTriangle,
      grad: "from-red-500 to-red-600",
    },
    {
      label: "Pending Verifications",
      value: summary.data?.pendingVerifications,
      icon: Clock,
      grad: "from-[#D4AF37] to-amber-600",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
            <Radar className="h-5 w-5 text-[#D4AF37]" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
              State Command Centre
            </p>
            <h1 className="text-lg font-semibold leading-none">
              Live Operations
            </h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpis.map(({ label, value, icon: Icon, grad }) => (
            <div
              key={label}
              className={`rounded-2xl bg-gradient-to-br ${grad} p-5 text-white shadow-lg`}
            >
              <Icon className="mb-3 h-6 w-6 opacity-90" />
              <p className="text-3xl font-bold">{value ?? "—"}</p>
              <p className="text-sm opacity-90">{label}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Map */}
          <Card className="border-white/60 bg-white/80 shadow-xl lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-[#001f3f]">Gate Network</CardTitle>
              <CardDescription>Live status across the state</CardDescription>
            </CardHeader>
            <CardContent>
              <GateMap />
            </CardContent>
          </Card>

          {/* Live entry/exit */}
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="text-[#001f3f]">Live Entry / Exit</CardTitle>
              <CardDescription>Latest gate events</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {(events.data ?? []).length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No recent events.
                </p>
              ) : (
                (events.data ?? []).map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full ${
                          e.direction === "ENTRY"
                            ? "bg-blue-50 text-blue-600"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {e.direction === "ENTRY" ? (
                          <LogIn className="h-3 w-3" />
                        ) : (
                          <LogOut className="h-3 w-3" />
                        )}
                      </span>
                      <span className="font-medium text-[#001f3f]">
                        {e.applicantName}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {e.gateId}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Applications by day */}
          <Card className="border-white/60 bg-white/80 shadow-xl lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-[#001f3f]">
                Applications · last 30 days
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byDay.data ?? []}>
                    <XAxis
                      dataKey="label"
                      tickFormatter={(v: string) => v.slice(5)}
                      interval="preserveStartEnd"
                      minTickGap={24}
                      fontSize={11}
                    />
                    <YAxis allowDecimals={false} fontSize={11} width={28} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#001f3f" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Status donut */}
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="text-[#001f3f]">Status Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="count"
                      nameKey="label"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={2}
                    >
                      {statusData.map((s) => (
                        <Cell key={s.label} fill={s.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {statusData.map((s) => (
                  <span key={s.label} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    {PERMIT_STATUS_CONFIG[s.label as PermitStatus]?.label ??
                      s.label}{" "}
                    ({s.count})
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Overstay table */}
        <Card className="border-white/60 bg-white/80 shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#001f3f]">
              <AlertTriangle className="h-5 w-5 text-red-500" /> Overstay Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {(overstays.data ?? []).length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No overstays.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-y border-border bg-slate-50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="hidden px-4 py-3 font-medium sm:table-cell">
                        Gate
                      </th>
                      <th className="hidden px-4 py-3 font-medium md:table-cell">
                        Exit date
                      </th>
                      <th className="px-4 py-3 font-medium">Overdue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(overstays.data ?? []).map((o) => (
                      <tr key={o.id} className="border-b border-border/60">
                        <td className="px-4 py-3 font-medium text-[#001f3f]">
                          {o.applicantName}
                        </td>
                        <td className="hidden px-4 py-3 sm:table-cell">
                          {o.entryGate}
                        </td>
                        <td className="hidden px-4 py-3 md:table-cell">
                          {o.exitDate}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                            {o.daysOverdue}d
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
