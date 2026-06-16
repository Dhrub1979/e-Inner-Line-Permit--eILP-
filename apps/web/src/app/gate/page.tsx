"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  CheckCircle2,
  Loader2,
  LogIn,
  LogOut,
  QrCode,
  ScanLine,
  UserRound,
  Wifi,
  XCircle,
} from "lucide-react";
import {
  getGateEvents,
  scanGate,
  type GateDirection,
  type GateScanResult,
} from "@/lib/api/gate";
import { GATES } from "@/lib/gates";
import { formatDate } from "@/lib/permit-status";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function extractPermitId(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/verify\/([0-9a-f-]{36})/i);
  return match ? match[1] : trimmed;
}

export default function GatePage() {
  const { data: session } = useSession();
  const token = session?.accessToken;
  const queryClient = useQueryClient();

  const [gateId, setGateId] = useState(GATES[0].id);
  const [direction, setDirection] = useState<GateDirection>("ENTRY");
  const [permitInput, setPermitInput] = useState("");
  const [result, setResult] = useState<GateScanResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastSync, setLastSync] = useState<string>("");

  useEffect(() => {
    setLastSync(new Date().toLocaleTimeString());
  }, []);

  const eventsQuery = useQuery({
    queryKey: ["gate-events"],
    queryFn: () => getGateEvents(token),
    enabled: !!token,
  });

  const events = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data]);

  const doScan = async () => {
    const permitId = extractPermitId(permitInput);
    if (!/^[0-9a-f-]{36}$/i.test(permitId)) {
      toast.error("Enter or scan a valid permit ID.");
      return;
    }
    setBusy(true);
    try {
      const res = await scanGate(permitId, gateId, direction, token);
      setResult(res);
      setLastSync(new Date().toLocaleTimeString());
      await queryClient.invalidateQueries({ queryKey: ["gate-events"] });
    } catch {
      toast.error("Scan failed. Check connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const go = result?.decision === "GO";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
              <ScanLine className="h-5 w-5 text-[#D4AF37]" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
                Check Gate
              </p>
              <h1 className="text-lg font-semibold leading-none">
                Permit Verification
              </h1>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/30">
            <Wifi className="h-3.5 w-3.5" /> Online · synced {lastSync || "—"}
          </span>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2">
        {/* Scan panel */}
        <Card className="border-white/60 bg-white/80 shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#001f3f]">
              <QrCode className="h-5 w-5 text-[#D4AF37]" /> Scan / Lookup
            </CardTitle>
            <CardDescription>
              Scan the permit QR or enter the Permit ID manually.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Gate</Label>
              <Select value={gateId} onValueChange={setGateId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GATES.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Direction</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={direction === "ENTRY" ? "default" : "outline"}
                  onClick={() => setDirection("ENTRY")}
                  className="gap-2"
                >
                  <LogIn className="h-4 w-4" /> Entry
                </Button>
                <Button
                  type="button"
                  variant={direction === "EXIT" ? "default" : "outline"}
                  onClick={() => setDirection("EXIT")}
                  className="gap-2"
                >
                  <LogOut className="h-4 w-4" /> Exit
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="permit">Permit ID / QR data</Label>
              <Input
                id="permit"
                placeholder="Paste permit ID or QR URL"
                value={permitInput}
                onChange={(e) => setPermitInput(e.target.value)}
              />
            </div>

            <Button onClick={doScan} disabled={busy} className="w-full gap-2">
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ScanLine className="h-4 w-4" />
              )}
              Verify Permit
            </Button>

            {/* Result */}
            {result && (
              <div
                className={`overflow-hidden rounded-xl border ${
                  go
                    ? "border-emerald-300 bg-emerald-50"
                    : "border-red-300 bg-red-50"
                }`}
              >
                <div
                  className={`flex items-center gap-3 px-4 py-3 text-white ${
                    go ? "bg-emerald-600" : "bg-red-600"
                  }`}
                >
                  {go ? (
                    <CheckCircle2 className="h-7 w-7" />
                  ) : (
                    <XCircle className="h-7 w-7" />
                  )}
                  <div>
                    <p className="text-xl font-black leading-none">
                      {result.decision}
                    </p>
                    <p className="text-xs opacity-90">
                      {go ? "Allow passage" : result.reason ?? "Deny passage"}
                    </p>
                  </div>
                </div>
                {result.applicantName && (
                  <div className="flex items-center gap-3 p-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-slate-300 ring-2 ring-slate-200">
                      <UserRound className="h-7 w-7" />
                    </div>
                    <div className="flex-1 text-sm">
                      <p className="font-semibold text-[#001f3f]">
                        {result.applicantName}
                      </p>
                      <p className="text-muted-foreground">
                        Valid {formatDate(result.validFrom)} –{" "}
                        {formatDate(result.validTo)}
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <ArrowLeftRight className="h-3 w-3" /> Entries{" "}
                        {result.entryCount} · Exits {result.exitCount}
                      </p>
                    </div>
                    {result.status && <StatusBadge status={result.status} />}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Entry log */}
        <Card className="border-white/60 bg-white/80 shadow-xl">
          <CardHeader>
            <CardTitle className="text-[#001f3f]">Recent Scans</CardTitle>
            <CardDescription>Last 20 entry/exit events</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {events.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No scans yet.
              </p>
            ) : (
              events.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-white px-3 py-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full ${
                        e.direction === "ENTRY"
                          ? "bg-blue-50 text-blue-600"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {e.direction === "ENTRY" ? (
                        <LogIn className="h-3.5 w-3.5" />
                      ) : (
                        <LogOut className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div>
                      <p className="font-medium text-[#001f3f]">
                        {e.applicantName}
                      </p>
                      <p className="text-xs text-muted-foreground">{e.gateId}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(e.at).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
