"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  ClipboardList,
  LogIn,
  LogOut,
  MapPin,
  RadioTower,
  Search,
  Siren,
} from "lucide-react";
import {
  createIncident,
  getIncidents,
  getOverstays,
  searchPermits,
  type PermitSearchResult,
} from "@/lib/api/enforcement";
import { getPermitMovements, type GateEventView } from "@/lib/api/gate";
import { formatDate, formatDateTime } from "@/lib/permit-status";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function EnforcementPage() {
  const { data: session } = useSession();
  const token = session?.accessToken;
  const queryClient = useQueryClient();

  const [q, setQ] = useState("");
  const [results, setResults] = useState<PermitSearchResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [movements, setMovements] = useState<GateEventView[]>([]);
  const [form, setForm] = useState({
    permitId: "",
    location: "",
    nature: "",
    actionTaken: "",
  });
  const [busy, setBusy] = useState(false);

  const overstaysQuery = useQuery({
    queryKey: ["overstays"],
    queryFn: () => getOverstays(token),
    enabled: !!token,
  });
  const incidentsQuery = useQuery({
    queryKey: ["incidents"],
    queryFn: () => getIncidents(token),
    enabled: !!token,
  });

  const overstays = useMemo(
    () => overstaysQuery.data ?? [],
    [overstaysQuery.data],
  );
  const incidents = useMemo(
    () => incidentsQuery.data ?? [],
    [incidentsQuery.data],
  );

  const runSearch = async () => {
    if (q.trim().length === 0) return;
    try {
      setResults(await searchPermits(q.trim(), token));
    } catch {
      toast.error("Search failed.");
    }
  };

  const loadMovements = async (id: string) => {
    setSelectedId(id);
    try {
      setMovements(await getPermitMovements(id, token));
    } catch {
      setMovements([]);
    }
  };

  const submitIncident = async () => {
    if (form.location.length < 2 || form.nature.length < 2 || form.actionTaken.length < 2) {
      toast.error("Fill in location, nature and action taken.");
      return;
    }
    setBusy(true);
    try {
      await createIncident(
        {
          permitId: form.permitId || undefined,
          location: form.location,
          nature: form.nature,
          actionTaken: form.actionTaken,
        },
        token,
      );
      toast.success("Incident reported.");
      setForm({ permitId: "", location: "", nature: "", actionTaken: "" });
      await queryClient.invalidateQueries({ queryKey: ["incidents"] });
    } catch {
      toast.error("Could not file incident.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
              <Siren className="h-5 w-5 text-[#D4AF37]" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
                Enforcement · DTF
              </p>
              <h1 className="text-lg font-semibold leading-none">
                Field Operations
              </h1>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/30">
            <RadioTower className="h-3.5 w-3.5" /> Synced · offline-ready
          </span>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* Search + movements */}
        <div className="space-y-6">
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <Search className="h-5 w-5 text-[#D4AF37]" /> Search
              </CardTitle>
              <CardDescription>By permit ID or applicant name</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Permit ID or name…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && runSearch()}
                />
                <Button onClick={runSearch} className="gap-2">
                  <Search className="h-4 w-4" />
                </Button>
              </div>
              {results.map((r) => (
                <button
                  key={r.id}
                  onClick={() => loadMovements(r.id)}
                  className={`flex w-full items-center justify-between rounded-lg border p-3 text-left text-sm transition-colors ${
                    selectedId === r.id
                      ? "border-[#D4AF37] bg-[#D4AF37]/10"
                      : "border-border hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <p className="font-medium text-[#001f3f]">{r.applicantName}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.nationality} · {r.entryGate}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </button>
              ))}
            </CardContent>
          </Card>

          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <MapPin className="h-5 w-5 text-[#D4AF37]" /> Movement Timeline
              </CardTitle>
              <CardDescription>
                Gate entry/exit events {selectedId ? "" : "(select a permit)"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!selectedId ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Search and select a permit to view movements.
                </p>
              ) : movements.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No gate events recorded for this permit.
                </p>
              ) : (
                <ol className="space-y-2">
                  {movements.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-center gap-3 rounded-lg border border-border bg-white px-3 py-2 text-sm"
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full ${
                          m.direction === "ENTRY"
                            ? "bg-blue-50 text-blue-600"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {m.direction === "ENTRY" ? (
                          <LogIn className="h-3.5 w-3.5" />
                        ) : (
                          <LogOut className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <span className="flex-1 font-medium text-[#001f3f]">
                        {m.direction} · {m.gateId}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(m.at)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Overstays + incidents */}
        <div className="space-y-6">
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <AlertTriangle className="h-5 w-5 text-red-500" /> Overstay Alerts
              </CardTitle>
              <CardDescription>Permits past their exit date</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {overstays.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No overstays. 🎉
                </p>
              ) : (
                overstays.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50/60 px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#001f3f]">
                        {o.applicantName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {o.entryGate} · exit {formatDate(o.exitDate)}
                      </p>
                    </div>
                    <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                      {o.daysOverdue}d overdue
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <ClipboardList className="h-5 w-5 text-[#D4AF37]" /> Report Incident
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="loc">Location</Label>
                  <Input
                    id="loc"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="nat">Nature</Label>
                  <Input
                    id="nat"
                    value={form.nature}
                    onChange={(e) => setForm({ ...form, nature: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pid">Permit ID (optional)</Label>
                <Input
                  id="pid"
                  value={form.permitId}
                  onChange={(e) => setForm({ ...form, permitId: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="act">Action Taken</Label>
                <Textarea
                  id="act"
                  value={form.actionTaken}
                  onChange={(e) =>
                    setForm({ ...form, actionTaken: e.target.value })
                  }
                />
              </div>
              <Button onClick={submitIncident} disabled={busy} className="w-full">
                File Incident Report
              </Button>

              {incidents.length > 0 && (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Recent incidents
                  </p>
                  {incidents.slice(0, 5).map((i) => (
                    <div
                      key={i.id}
                      className="rounded-lg border border-border bg-white px-3 py-2 text-sm"
                    >
                      <p className="font-medium text-[#001f3f]">
                        {i.nature} · {i.location}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {i.actionTaken}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
