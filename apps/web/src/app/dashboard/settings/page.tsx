"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Activity,
  Bell,
  Database,
  DoorOpen,
  HardDrive,
  RadioTower,
  Settings,
  ShieldAlert,
  Ticket,
  Users,
} from "lucide-react";
import { GATES } from "@/lib/gates";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";
const ADMIN_ROLES = ["dept-admin", "super-admin"];

const ROLE_TABLE = [
  { role: "Citizen", desc: "Apply for and track permits" },
  { role: "Desk Officer", desc: "Review and process applications" },
  { role: "Police Verifier", desc: "Clear / flag / reject verifications" },
  { role: "Gate Officer", desc: "Scan permits at check gates" },
  { role: "DTF", desc: "Enforcement, overstays, incidents" },
  { role: "Dept Admin", desc: "Approve, bulk actions, analytics" },
  { role: "Super Admin", desc: "Full system access" },
];

const PERMIT_TYPES = [
  { type: "Tourist", validity: "30 days", fee: "₹100" },
  { type: "Business", validity: "90 days", fee: "₹500" },
  { type: "Official", validity: "180 days", fee: "Nil" },
];

const OFFICERS = ["Insp. Tana", "SI Doley", "Insp. Riba", "SI Megu", "Insp. Bam"];

export default function SettingsPage() {
  const { data: session } = useSession();
  const authorized = (session?.roles ?? []).some((r) => ADMIN_ROLES.includes(r));

  const [mounted, setMounted] = useState(false);
  const [apiUp, setApiUp] = useState<boolean | null>(null);
  const [sms, setSms] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    setMounted(true);
    setSms(
      localStorage.getItem("eilp-tpl-sms") ??
        "Dear {name}, your ILP {permitId} is now {status}. - Govt of AP",
    );
    setEmail(
      localStorage.getItem("eilp-tpl-email") ??
        "Hello {name},\n\nYour Inner Line Permit ({permitId}) status is now {status}.\n\nRegards,\ne-ILP Portal",
    );
    fetch(`${API_URL}/api/v1/health`)
      .then((r) => setApiUp(r.ok))
      .catch(() => setApiUp(false));
  }, []);

  const saveTemplates = () => {
    localStorage.setItem("eilp-tpl-sms", sms);
    localStorage.setItem("eilp-tpl-email", email);
    toast.success("Notification templates saved.");
  };

  const gatesOnline = GATES.filter((g) => g.status === "online").length;

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <Card className="max-w-md border-amber-200 bg-amber-50/60">
          <CardContent className="flex items-center gap-3 p-6 text-amber-800">
            <ShieldAlert className="h-5 w-5" /> Admin access required.
          </CardContent>
        </Card>
      </div>
    );
  }

  const health = [
    { label: "API", ok: apiUp ?? false, detail: apiUp === null ? "checking…" : apiUp ? "online" : "offline", icon: Activity },
    { label: "Database", ok: !!apiUp, detail: apiUp ? "connected" : "unknown", icon: Database },
    { label: "Object Storage", ok: true, detail: "configured", icon: HardDrive },
    { label: "Gates", ok: true, detail: `${gatesOnline}/${GATES.length} online`, icon: RadioTower },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
            <Settings className="h-5 w-5 text-[#D4AF37]" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
              Administration
            </p>
            <h1 className="text-lg font-semibold leading-none">System Settings</h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* System health */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {health.map(({ label, ok, detail, icon: Icon }) => (
            <Card key={label} className="border-white/60 bg-white/80 shadow-sm">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {label}
                  </p>
                  <p className="flex items-center gap-1.5 font-semibold text-[#001f3f]">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        ok ? "bg-emerald-500" : "bg-red-500"
                      }`}
                    />
                    {detail}
                  </p>
                </div>
                <Icon className="h-6 w-6 text-[#D4AF37]" />
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Gate management */}
          <Card className="border-white/60 bg-white/80 shadow-xl lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <DoorOpen className="h-5 w-5 text-[#D4AF37]" /> Gate Management
              </CardTitle>
              <CardDescription>25 check gates · status & assignment</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-80 overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0">
                    <tr className="border-y border-border bg-slate-50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-2 font-medium">Gate</th>
                      <th className="hidden px-4 py-2 font-medium sm:table-cell">District</th>
                      <th className="px-4 py-2 font-medium">Status</th>
                      <th className="hidden px-4 py-2 font-medium md:table-cell">Last sync</th>
                      <th className="hidden px-4 py-2 font-medium lg:table-cell">Officer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {GATES.map((g, i) => (
                      <tr key={g.id} className="border-b border-border/60">
                        <td className="px-4 py-2 font-medium text-[#001f3f]">{g.name}</td>
                        <td className="hidden px-4 py-2 text-muted-foreground sm:table-cell">{g.district}</td>
                        <td className="px-4 py-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                              g.status === "online"
                                ? "bg-emerald-50 text-emerald-700"
                                : g.status === "alert"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-red-50 text-red-700"
                            }`}
                          >
                            {g.status}
                          </span>
                        </td>
                        <td className="hidden px-4 py-2 text-muted-foreground md:table-cell">
                          {g.status === "offline" ? "—" : `${(i % 9) + 1} min ago`}
                        </td>
                        <td className="hidden px-4 py-2 text-muted-foreground lg:table-cell">
                          {OFFICERS[i % OFFICERS.length]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* RBAC */}
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <Users className="h-5 w-5 text-[#D4AF37]" /> Roles (RBAC)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {ROLE_TABLE.map((r) => (
                <div
                  key={r.role}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-white px-3 py-2 text-sm"
                >
                  <span className="font-medium text-[#001f3f]">{r.role}</span>
                  <span className="text-right text-xs text-muted-foreground">
                    {r.desc}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Permit types */}
          <Card className="border-white/60 bg-white/80 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <Ticket className="h-5 w-5 text-[#D4AF37]" /> Permit Types
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {PERMIT_TYPES.map((p) => (
                <div
                  key={p.type}
                  className="flex items-center justify-between rounded-lg border border-border bg-white px-3 py-2 text-sm"
                >
                  <span className="font-medium text-[#001f3f]">{p.type}</span>
                  <span className="text-xs text-muted-foreground">
                    {p.validity} · {p.fee}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Notification templates */}
          <Card className="border-white/60 bg-white/80 shadow-xl lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                <Bell className="h-5 w-5 text-[#D4AF37]" /> Notification Templates
              </CardTitle>
              <CardDescription>
                Placeholders: {"{name}"}, {"{permitId}"}, {"{status}"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {mounted && (
                <>
                  <div className="space-y-1.5">
                    <p className="text-sm font-medium text-[#001f3f]">SMS</p>
                    <Textarea value={sms} onChange={(e) => setSms(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-sm font-medium text-[#001f3f]">Email</p>
                    <Textarea
                      className="min-h-[120px]"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <Button onClick={saveTemplates}>Save Templates</Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
