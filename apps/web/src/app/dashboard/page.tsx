import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  BarChart3,
  Boxes,
  ClipboardList,
  FilePlus2,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  Radar,
  ScanLine,
  ShieldCheck,
  Siren,
  Settings as SettingsIcon,
  UserRound,
} from "lucide-react";
import { auth, signOut } from "@/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

interface HealthResult {
  ok: boolean;
  status?: string;
  timestamp?: string;
  error?: string;
}

async function checkApiHealth(token?: string): Promise<HealthResult> {
  try {
    const res = await fetch(`${API_URL}/api/v1/health`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, error: `API responded with ${res.status}` };
    const data = (await res.json()) as { status: string; timestamp: string };
    return {
      ok: data.status === "ok",
      status: data.status,
      timestamp: data.timestamp,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unreachable" };
  }
}

const modules = [
  { title: "Command Centre", href: "/dashboard/command", icon: Radar },
  { title: "Permit Review", href: "/dashboard/admin", icon: ClipboardList },
  { title: "Police Queue", href: "/dashboard/police", icon: ShieldCheck },
  { title: "Check Gate", href: "/gate", icon: ScanLine },
  { title: "Enforcement / DTF", href: "/enforcement", icon: Siren },
  { title: "Analytics / MIS", href: "/dashboard/analytics", icon: BarChart3 },
  { title: "Audit Trail", href: "/dashboard/audit", icon: Boxes },
  { title: "System Settings", href: "/dashboard/settings", icon: SettingsIcon },
  { title: "Privacy & Consent", href: "/dashboard/consent", icon: Lock },
];

const quickActions = [
  {
    title: "Apply for Permit",
    description: "Start a new Inner Line Permit application.",
    icon: FilePlus2,
    href: "/apply",
  },
  {
    title: "My Applications",
    description: "Track the status of your submissions.",
    icon: FileText,
    href: "/dashboard/citizen",
  },
  {
    title: "Profile",
    description: "Manage your account and documents.",
    icon: UserRound,
    href: undefined,
  },
];

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user;
  const firstName = user.name?.split(" ")[0] ?? user.email ?? "there";
  const health = await checkApiHealth(session.accessToken);

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-[#001f3f] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15">
              <LayoutDashboard className="h-5 w-5 text-[#D4AF37]" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
                e-ILP Portal
              </p>
              <h1 className="text-lg font-semibold leading-none">Dashboard</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-white/80 sm:inline">
              {user.name ?? user.email}
            </span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <Button type="submit" variant="secondary" size="sm" className="gap-2">
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            </form>
          </div>
        </div>
      </header>

      <div className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-[#001f3f]/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute right-0 top-48 h-80 w-80 rounded-full bg-[#D4AF37]/15 blur-3xl"
        />

        <main className="relative mx-auto min-h-[calc(100vh-72px)] max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
          <section className="space-y-1">
            <h2 className="text-3xl font-bold text-[#001f3f]">
              Welcome back, <span className="text-[#D4AF37]">{firstName}</span> 👋
            </h2>
            <p className="text-muted-foreground">
              Here&rsquo;s an overview of your Inner Line Permit portal.
            </p>
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* System Status */}
            <Card className="relative overflow-hidden border-white/50 bg-white/70 shadow-xl backdrop-blur-sm lg:col-span-1">
              <div
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#D4AF37]/25 blur-2xl"
              />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[#001f3f]">
                  <Activity className="h-5 w-5 text-[#D4AF37]" />
                  System Status
                </CardTitle>
                <CardDescription>NestJS API · authenticated call</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {health.ok ? (
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-sm font-semibold text-emerald-700 shadow-[0_0_16px_rgba(16,185,129,0.5)] ring-1 ring-emerald-500/40">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    </span>
                    Operational
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full bg-red-500/15 px-3 py-1 text-sm font-semibold text-red-700 shadow-[0_0_16px_rgba(239,68,68,0.5)] ring-1 ring-red-500/40">
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
                    Offline
                  </span>
                )}
                <dl className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between border-b border-border/60 py-1.5">
                    <dt className="text-muted-foreground">Endpoint</dt>
                    <dd className="font-mono text-xs">/api/v1/health</dd>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-muted-foreground">Reported status</dt>
                    <dd className="font-medium">
                      {health.ok ? health.status : health.error ?? "—"}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            {/* Identity */}
            <Card className="relative overflow-hidden border-white/50 bg-white/70 shadow-xl backdrop-blur-sm lg:col-span-2">
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-[#001f3f]/10 blur-2xl"
              />
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div className="space-y-1">
                  <CardTitle className="text-[#001f3f]">Your Session</CardTitle>
                  <CardDescription>Identity provided by Keycloak SSO.</CardDescription>
                </div>
                <Badge variant="secondary">Authenticated</Badge>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/5 p-4">
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      Name
                    </dt>
                    <dd className="mt-1 text-lg font-semibold text-[#001f3f]">
                      {user.name ?? "—"}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-[#001f3f]/15 bg-[#001f3f]/5 p-4">
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      Email
                    </dt>
                    <dd className="mt-1 text-lg font-semibold text-[#001f3f]">
                      {user.email ?? "—"}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>

          {/* Quick actions */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-[#001f3f]">Quick actions</h3>
            <div className="grid gap-6 sm:grid-cols-3">
              {quickActions.map(({ title, description, icon: Icon, href }) => {
                const card = (
                  <Card className="group h-full cursor-pointer border-white/50 bg-white/70 shadow-md backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:shadow-xl">
                    <CardContent className="flex items-start gap-4 p-6">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37] transition-colors group-hover:bg-[#D4AF37] group-hover:text-[#001f3f]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-semibold text-[#001f3f]">{title}</p>
                        <p className="text-sm text-muted-foreground">{description}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
                return href ? (
                  <Link key={title} href={href} className="block">
                    {card}
                  </Link>
                ) : (
                  <div key={title}>{card}</div>
                );
              })}
            </div>
          </section>

          {/* Modules */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-[#001f3f]">Modules</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3">
              {modules.map(({ title, href, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex items-center gap-3 rounded-xl border border-white/50 bg-white/70 p-4 shadow-sm backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-[#D4AF37]/50 hover:shadow-md"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#001f3f]/5 text-[#001f3f] transition-colors group-hover:bg-[#D4AF37]/20 group-hover:text-[#D4AF37]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-medium text-[#001f3f]">
                    {title}
                  </span>
                </Link>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Access depends on your role — modules you aren&rsquo;t authorised
              for will show a permission notice.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}
