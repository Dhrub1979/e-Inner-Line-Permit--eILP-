"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Download,
  Fingerprint,
  History,
  MapPin,
  ScanFace,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface ConsentDef {
  id: string;
  label: string;
  description: string;
  icon: typeof Fingerprint;
}

const CONSENTS: ConsentDef[] = [
  { id: "aadhaar", label: "Aadhaar eKYC", description: "Aadhaar-based identity verification (DPDP Act 2023).", icon: Fingerprint },
  { id: "face", label: "Face Verification", description: "AI liveness & facial matching during onboarding.", icon: ScanFace },
  { id: "location", label: "Location Tracking", description: "Gate location data for movement & enforcement.", icon: MapPin },
];

interface ConsentState {
  given: boolean;
  at: string;
}
interface LogEntry {
  label: string;
  action: "granted" | "withdrawn";
  at: string;
}

const STATE_KEY = "eilp-consents";
const LOG_KEY = "eilp-consent-log";

export default function ConsentPage() {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<Record<string, ConsentState>>({});
  const [log, setLog] = useState<LogEntry[]>([]);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const rawState = localStorage.getItem(STATE_KEY);
    const rawLog = localStorage.getItem(LOG_KEY);
    setState(
      rawState
        ? (JSON.parse(rawState) as Record<string, ConsentState>)
        : {
            aadhaar: { given: true, at: new Date().toISOString() },
            face: { given: true, at: new Date().toISOString() },
            location: { given: false, at: new Date().toISOString() },
          },
    );
    if (rawLog) setLog(JSON.parse(rawLog) as LogEntry[]);
    setMounted(true);
  }, []);

  const persist = (
    nextState: Record<string, ConsentState>,
    nextLog: LogEntry[],
  ) => {
    setState(nextState);
    setLog(nextLog);
    localStorage.setItem(STATE_KEY, JSON.stringify(nextState));
    localStorage.setItem(LOG_KEY, JSON.stringify(nextLog));
  };

  const toggle = (def: ConsentDef) => {
    const now = new Date().toISOString();
    const given = !(state[def.id]?.given ?? false);
    const nextState = { ...state, [def.id]: { given, at: now } };
    const nextLog: LogEntry[] = [
      { label: def.label, action: given ? "granted" : "withdrawn", at: now },
      ...log,
    ];
    persist(nextState, nextLog);
    toast.success(`${def.label} ${given ? "granted" : "withdrawn"}.`);
  };

  const downloadData = () => {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), consents: state, log }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eilp-my-data.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Your data export has been downloaded.");
  };

  const requestDeletion = () => {
    if (confirmText !== "DELETE") {
      toast.error('Type "DELETE" to confirm.');
      return;
    }
    setConfirmText("");
    setDeleting(false);
    toast.success("Account deletion request submitted for review.");
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
            <ShieldCheck className="h-5 w-5 text-[#D4AF37]" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
              Privacy · DPDP Act 2023
            </p>
            <h1 className="text-lg font-semibold leading-none">
              Consent Management
            </h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        {/* Consents */}
        <Card className="border-white/60 bg-white/80 shadow-xl">
          <CardHeader>
            <CardTitle className="text-[#001f3f]">Your Consents</CardTitle>
            <CardDescription>
              Manage how your data is used. Withdraw anytime.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {CONSENTS.map((def) => {
              const given = state[def.id]?.given ?? false;
              const Icon = def.icon;
              return (
                <div
                  key={def.id}
                  className="flex items-center justify-between gap-4 rounded-lg border border-border bg-white p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#001f3f]/5 text-[#001f3f]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium text-[#001f3f]">{def.label}</p>
                      <p className="text-sm text-muted-foreground">
                        {def.description}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant={given ? "secondary" : "outline"}
                    size="sm"
                    onClick={() => toggle(def)}
                  >
                    {given ? "Granted" : "Withdrawn"}
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Data rights */}
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="text-[#001f3f]">Your Data Rights</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button onClick={downloadData} variant="outline" className="w-full gap-2">
                <Download className="h-4 w-4" /> Download my data
              </Button>
              {!deleting ? (
                <Button
                  onClick={() => setDeleting(true)}
                  variant="destructive"
                  className="w-full gap-2"
                >
                  <Trash2 className="h-4 w-4" /> Request account deletion
                </Button>
              ) : (
                <div className="space-y-2 rounded-lg border border-red-200 bg-red-50/60 p-3">
                  <p className="text-sm text-red-700">
                    This is irreversible. Type <strong>DELETE</strong> to confirm.
                  </p>
                  <Input
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="DELETE"
                  />
                  <div className="flex gap-2">
                    <Button onClick={requestDeletion} variant="destructive" size="sm">
                      Confirm
                    </Button>
                    <Button
                      onClick={() => {
                        setDeleting(false);
                        setConfirmText("");
                      }}
                      variant="outline"
                      size="sm"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Audit log */}
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <History className="h-5 w-5 text-[#D4AF37]" /> Consent Log
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {log.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No changes yet.
                </p>
              ) : (
                log.slice(0, 8).map((l, i) => (
                  <div
                    key={`${l.at}-${i}`}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-[#001f3f]">
                      {l.label} ·{" "}
                      <span
                        className={
                          l.action === "granted"
                            ? "text-emerald-600"
                            : "text-red-600"
                        }
                      >
                        {l.action}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(l.at).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
