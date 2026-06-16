import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const highlights = [
  "Secure e-Pramaan / Keycloak Single Sign-On",
  "Apply, track and renew Inner Line Permits",
  "Government-grade data protection",
];

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#001f3f] p-12 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#D4AF37]/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-16 right-0 h-80 w-80 rounded-full bg-[#D4AF37]/10 blur-3xl"
        />

        <div className="relative flex items-center gap-2">
          <ShieldCheck className="h-7 w-7 text-[#D4AF37]" />
          <span className="text-lg font-semibold tracking-wide">e-ILP</span>
        </div>

        <div className="relative space-y-6">
          <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
            Arunachal Pradesh{" "}
            <span className="text-[#D4AF37]">e-ILP Portal</span>
          </h1>
          <p className="max-w-md text-lg text-white/70">
            Apply for and manage Inner Line Permits securely — fast,
            transparent, and protected by government-grade Single Sign-On.
          </p>
          <ul className="space-y-3">
            {highlights.map((item) => (
              <li key={item} className="flex items-center gap-3 text-white/85">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37]" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-white/50">
          © Government of Arunachal Pradesh
        </p>
      </div>

      {/* Right: login card */}
      <div className="flex items-center justify-center bg-background p-6 sm:p-12">
        <Card className="w-full max-w-md border-border/60 shadow-xl">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <KeyRound className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-2xl text-primary">Welcome back</CardTitle>
            <CardDescription>
              Sign in to access your e-ILP dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-center text-sm font-medium text-foreground lg:hidden">
              Arunachal Pradesh e-ILP Portal
            </p>

            <form
              action={async () => {
                "use server";
                await signIn("keycloak", { redirectTo: "/dashboard/citizen" });
              }}
            >
              <Button type="submit" size="lg" className="w-full gap-2">
                <KeyRound className="h-4 w-4" />
                Sign in with Keycloak
                <span className="text-xs font-normal opacity-80">
                  (e-Pramaan placeholder)
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="text-center text-xs text-muted-foreground">
              By continuing, you agree to the terms of use of the e-ILP portal.
            </p>

            <div className="border-t border-border pt-3 text-center">
              <a
                href="/auth"
                className="text-xs font-medium text-primary hover:underline"
              >
                Other sign-in options (OTP · eKYC · Face)
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
