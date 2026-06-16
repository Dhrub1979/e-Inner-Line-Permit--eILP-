"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, FileText, Globe2, MapPin, ShieldAlert } from "lucide-react";
import {
  getAnalyticsOverstays,
  getMonthly,
  getOrigins,
  getSummary,
  getTopGates,
} from "@/lib/api/analytics";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ADMIN_ROLES = ["desk-officer", "supervisor", "dept-admin", "super-admin"];

export default function AnalyticsPage() {
  const { data: session } = useSession();
  const token = session?.accessToken;
  const authorized = (session?.roles ?? []).some((r) => ADMIN_ROLES.includes(r));
  const [months, setMonths] = useState(12);

  const monthly = useQuery({
    queryKey: ["an-monthly", months],
    queryFn: () => getMonthly(token, months),
    enabled: !!token && authorized,
  });
  const topGates = useQuery({
    queryKey: ["an-topgates"],
    queryFn: () => getTopGates(token, 10),
    enabled: !!token && authorized,
  });
  const origins = useQuery({
    queryKey: ["an-origins"],
    queryFn: () => getOrigins(token),
    enabled: !!token && authorized,
  });
  const overstays = useQuery({
    queryKey: ["an-overstays"],
    queryFn: () => getAnalyticsOverstays(token),
    enabled: !!token && authorized,
  });
  const summary = useQuery({
    queryKey: ["an-summary"],
    queryFn: () => getSummary(token),
    enabled: !!token && authorized,
  });

  const narrative = useMemo(() => {
    const total = summary.data?.totalPermits ?? 0;
    const topGate = topGates.data?.[0];
    const topOrigin = origins.data?.[0];
    const overdue = overstays.data?.length ?? 0;
    return `Over the selected period, ${total} permit application(s) were recorded across Arunachal Pradesh's 25 check gates. The highest-volume gate was ${
      topGate ? `${topGate.label} (${topGate.count})` : "—"
    }, and applicants originated primarily from ${
      topOrigin ? `${topOrigin.label} (${topOrigin.count})` : "—"
    }. There are currently ${overdue} active overstay alert(s) pending enforcement action.`;
  }, [summary.data, topGates.data, origins.data, overstays.data]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <Card className="max-w-md border-amber-200 bg-amber-50/60">
          <CardContent className="flex items-center gap-3 p-6 text-amber-800">
            <ShieldAlert className="h-5 w-5" /> Officials only.
          </CardContent>
        </Card>
      </div>
    );
  }

  const overdueTotal = overstays.data?.length ?? 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
              <BarChart3 className="h-5 w-5 text-[#D4AF37]" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
                Analytics · MIS
              </p>
              <h1 className="text-lg font-semibold leading-none">Reports</h1>
            </div>
          </div>
          <div className="w-40">
            <Select
              value={String(months)}
              onValueChange={(v) => setMonths(Number(v))}
            >
              <SelectTrigger className="bg-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="6">Last 6 months</SelectItem>
                <SelectItem value="12">Last 12 months</SelectItem>
                <SelectItem value="24">Last 24 months</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* MIS narrative */}
        <Card className="border-[#D4AF37]/40 bg-[#D4AF37]/5 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#001f3f]">
              <FileText className="h-5 w-5 text-[#D4AF37]" /> MIS Report Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-[#001f3f]">{narrative}</p>
          </CardContent>
        </Card>

        {/* Overstay stats */}
        <div className="grid grid-cols-3 gap-4">
          <StatTile label="Total Overstays" value={overdueTotal} tone="text-red-600" />
          <StatTile label="Pending" value={overdueTotal} tone="text-amber-600" />
          <StatTile label="Resolved" value={0} tone="text-emerald-600" />
        </div>

        {/* Monthly volume */}
        <Card className="border-white/60 bg-white/80 shadow-xl">
          <CardHeader>
            <CardTitle className="text-[#001f3f]">Permit Volume Trend</CardTitle>
            <CardDescription>Applications per month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly.data ?? []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" fontSize={11} />
                  <YAxis allowDecimals={false} fontSize={11} width={28} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#D4AF37" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Top gates */}
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <MapPin className="h-5 w-5 text-[#D4AF37]" /> Top Entry Gates
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topGates.data ?? []}
                    layout="vertical"
                    margin={{ left: 20 }}
                  >
                    <XAxis type="number" allowDecimals={false} fontSize={11} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={120}
                      fontSize={11}
                    />
                    <Tooltip />
                    <Bar dataKey="count" fill="#001f3f" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Origins */}
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <Globe2 className="h-5 w-5 text-[#D4AF37]" /> Applicant Origin
              </CardTitle>
              <CardDescription>By nationality</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {(origins.data ?? []).length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No data.
                </p>
              ) : (
                (origins.data ?? []).map((o) => {
                  const max = origins.data?.[0]?.count ?? 1;
                  return (
                    <div key={o.label} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-[#001f3f]">
                          {o.label}
                        </span>
                        <span className="text-muted-foreground">{o.count}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#D4AF37]"
                          style={{ width: `${(o.count / max) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

function StatTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <Card className="border-white/60 bg-white/80 shadow-sm">
      <CardContent className="p-5 text-center">
        <p className={`text-3xl font-bold ${tone}`}>{value}</p>
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
      </CardContent>
    </Card>
  );
}
