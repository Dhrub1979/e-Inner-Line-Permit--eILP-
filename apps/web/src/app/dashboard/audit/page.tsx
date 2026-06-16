"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  BadgeCheck,
  Boxes,
  Link2,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  getAuditTrail,
  verifyChain,
  type AuditTrail,
  type ChainVerification,
} from "@/lib/api/audit";
import { formatDateTime } from "@/lib/permit-status";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function extractId(raw: string): string {
  const m = raw.trim().match(/([0-9a-f-]{36})/i);
  return m ? m[1] : raw.trim();
}

export default function AuditPage() {
  const { data: session } = useSession();
  const token = session?.accessToken;

  const [input, setInput] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [trail, setTrail] = useState<AuditTrail | null>(null);
  const [verification, setVerification] = useState<ChainVerification | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const id = extractId(input);
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      toast.error("Enter a valid permit ID.");
      return;
    }
    setBusy(true);
    setVerification(null);
    try {
      setTrail(await getAuditTrail(id, token));
    } catch {
      toast.error("Could not load the audit trail.");
      setTrail(null);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!trail) return;
    try {
      const result = await verifyChain(trail.permitId, token);
      setVerification(result);
      toast.success("Chain verified on-chain.");
    } catch {
      toast.error("Verification failed.");
    }
  };

  const blocks = (trail?.blocks ?? []).filter((b) => {
    const d = b.timestamp.slice(0, 10);
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
            <Boxes className="h-5 w-5 text-[#D4AF37]" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
              Blockchain
            </p>
            <h1 className="text-lg font-semibold leading-none">Audit Trail</h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <Card className="border-white/60 bg-white/80 shadow-xl">
          <CardHeader>
            <CardTitle className="text-[#001f3f]">Trace a Permit</CardTitle>
            <CardDescription>
              Immutable, hash-chained ledger of every permit event.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="Permit ID or QR data"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && load()}
              />
              <Button onClick={load} disabled={busy} className="gap-2">
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Trace
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        {trail && (
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="text-[#001f3f]">
                  {trail.applicantName}
                </CardTitle>
                <CardDescription className="font-mono text-xs">
                  {trail.permitId}
                </CardDescription>
              </div>
              <div className="flex items-center gap-3">
                {verification?.intact && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <ShieldCheck className="h-3.5 w-3.5" /> Tamper-evident · intact
                  </span>
                )}
                <Button onClick={verify} variant="outline" size="sm" className="gap-2">
                  <BadgeCheck className="h-4 w-4" /> Verify on Chain
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {blocks.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No events in the selected range.
                </p>
              ) : (
                <ol className="relative space-y-4">
                  {blocks.map((b, i) => (
                    <li key={b.hash} className="relative flex gap-4">
                      {i < blocks.length - 1 && (
                        <span className="absolute left-4 top-9 -ml-px h-[calc(100%-0.5rem)] w-0.5 bg-[#D4AF37]/40" />
                      )}
                      <span className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#001f3f] text-xs font-bold text-white ring-4 ring-white">
                        {b.seq}
                      </span>
                      <div className="flex-1 rounded-lg border border-border bg-white p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#001f3f]">
                            {b.action}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatDateTime(b.timestamp)}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          {b.gateId && <span>Gate: {b.gateId}</span>}
                          {b.actor && (
                            <span>Officer: {b.actor.slice(0, 8)}…</span>
                          )}
                        </div>
                        <p className="mt-2 flex items-center gap-1.5 break-all font-mono text-[11px] text-[#001f3f]">
                          <Link2 className="h-3 w-3 shrink-0 text-[#D4AF37]" />
                          {b.hash}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
