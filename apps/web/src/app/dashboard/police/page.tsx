"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  getPermit,
  getPoliceQueue,
  submitPoliceVerification,
  type PoliceResult,
} from "@/lib/api/permits";
import { formatDate } from "@/lib/permit-status";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { PermitTimeline } from "@/components/dashboard/permit-timeline";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export default function PoliceQueuePage() {
  const { data: session, status: sessionStatus } = useSession();
  const token = session?.accessToken;
  const roles = session?.roles ?? [];
  const isAuthorized = roles.includes("police-verifier") ||
    roles.includes("super-admin");
  const queryClient = useQueryClient();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);

  const queueQuery = useQuery({
    queryKey: ["police-queue"],
    queryFn: () => getPoliceQueue(token, 1, 50),
    enabled: !!token && isAuthorized,
  });

  const queue = useMemo(() => queueQuery.data?.data ?? [], [queueQuery.data]);

  useEffect(() => {
    if (!selectedId && queue.length > 0) setSelectedId(queue[0].id);
  }, [queue, selectedId]);

  const detailQuery = useQuery({
    queryKey: ["permit", selectedId],
    queryFn: () => getPermit(selectedId as string, token),
    enabled: !!token && !!selectedId,
  });

  const submit = async (result: PoliceResult) => {
    if (remarks.trim().length < 3) {
      toast.error("Remarks are mandatory for police verification.");
      return;
    }
    if (!selectedId) return;
    setBusy(true);
    try {
      await submitPoliceVerification(selectedId, result, remarks, token);
      toast.success(`Verification recorded: ${result}.`);
      setRemarks("");
      setSelectedId(null);
      await queryClient.invalidateQueries({ queryKey: ["police-queue"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
            <ShieldCheck className="h-5 w-5 text-[#D4AF37]" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
              Police Verification
            </p>
            <h1 className="text-lg font-semibold leading-none">
              Verification Queue
            </h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {sessionStatus === "loading" ? (
          <div className="flex h-64 items-center justify-center text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
          </div>
        ) : !isAuthorized ? (
          <Card className="border-amber-200 bg-amber-50/60">
            <CardContent className="flex items-center gap-3 p-6 text-amber-800">
              <ShieldAlert className="h-5 w-5" />
              You need the police-verifier role to access this page.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Queue */}
            <Card className="border-white/60 bg-white/80 shadow-xl lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-[#001f3f]">
                  Pending ({queue.length})
                </CardTitle>
                <CardDescription>Applications under review</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {queueQuery.isLoading ? (
                  <div className="flex h-32 items-center justify-center text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                ) : queue.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Queue is clear. 🎉
                  </p>
                ) : (
                  queue.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      className={[
                        "flex w-full items-center justify-between rounded-lg border p-3 text-left transition-colors",
                        selectedId === p.id
                          ? "border-[#D4AF37] bg-[#D4AF37]/10"
                          : "border-border bg-white hover:bg-slate-50",
                      ].join(" ")}
                    >
                      <div>
                        <p className="text-sm font-medium text-[#001f3f]">
                          {p.applicantName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {p.travelDetails.entryGate} · {formatDate(p.createdAt)}
                        </p>
                      </div>
                      {p.watchlistHit && (
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                      )}
                    </button>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Detail */}
            <Card className="border-white/60 bg-white/80 shadow-xl lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-[#001f3f]">
                  Verification Detail
                </CardTitle>
                <CardDescription>
                  {detailQuery.data
                    ? `Ref ${detailQuery.data.id.slice(0, 8).toUpperCase()}`
                    : "Select an application"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {!selectedId || detailQuery.isLoading || !detailQuery.data ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    {selectedId ? "Loading…" : "No application selected."}
                  </p>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#001f3f]">
                        {detailQuery.data.applicantName}
                      </span>
                      <StatusBadge status={detailQuery.data.status} />
                    </div>

                    {detailQuery.data.watchlistHit && (
                      <div className="flex items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200">
                        <AlertTriangle className="h-4 w-4" /> CCTNS watchlist
                        match — review carefully
                      </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                      <dl className="space-y-1.5 text-sm">
                        <Row label="Nationality" value={detailQuery.data.nationality} />
                        <Row label="DOB" value={formatDate(detailQuery.data.dob)} />
                        <Row label="Purpose" value={detailQuery.data.travelDetails.purpose} />
                        <Row label="Entry Gate" value={detailQuery.data.travelDetails.entryGate} />
                        <Row label="Entry → Exit" value={`${formatDate(detailQuery.data.travelDetails.entryDate)} → ${formatDate(detailQuery.data.travelDetails.exitDate)}`} />
                      </dl>
                      <dl className="space-y-1.5 text-sm">
                        <Row label="Sponsor" value={detailQuery.data.sponsorDetails.sponsorName} />
                        <Row label="Relationship" value={detailQuery.data.sponsorDetails.relationship} />
                        <Row label="Contact" value={detailQuery.data.sponsorDetails.sponsorContact} />
                      </dl>
                    </div>

                    <div className="rounded-lg border border-border bg-slate-50/60 p-4">
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Verification Timeline
                      </p>
                      <PermitTimeline
                        history={detailQuery.data.statusHistory}
                        status={detailQuery.data.status}
                      />
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="police-remarks"
                        className="text-sm font-medium text-[#001f3f]"
                      >
                        Case notes / remarks (required)
                      </label>
                      <Textarea
                        id="police-remarks"
                        placeholder="Document your verification findings…"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <Button
                        disabled={busy}
                        onClick={() => submit("CLEAR")}
                        className="gap-2 bg-emerald-600 hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Clear
                      </Button>
                      <Button
                        disabled={busy}
                        onClick={() => submit("FLAG")}
                        className="gap-2 bg-[#D4AF37] text-[#001f3f] hover:bg-[#D4AF37]/90"
                      >
                        <Flag className="h-4 w-4" /> Flag
                      </Button>
                      <Button
                        disabled={busy}
                        variant="destructive"
                        onClick={() => submit("REJECT")}
                        className="gap-2"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 py-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium text-[#001f3f]">{value}</dd>
    </div>
  );
}
