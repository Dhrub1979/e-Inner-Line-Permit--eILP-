"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  UserCog,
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
import { Label } from "@/components/ui/label";

type Phase = "credentials" | "2fa" | "success";

export default function OfficialLoginPage() {
  const [phase, setPhase] = useState<Phase>("credentials");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const submitCredentials = () => {
    if (username.trim().length < 3 || password.length < 4) {
      toast.error("Enter your username and password.");
      return;
    }
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setPhase("2fa");
      toast.success("2FA code sent to your authenticator (demo: 654321)");
    }, 700);
  };

  const verify2fa = () => {
    if (!/^\d{6}$/.test(code)) {
      toast.error("Enter the 6-digit 2FA code.");
      return;
    }
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setPhase("success");
    }, 700);
  };

  return (
    <Card className="w-full max-w-md text-[#001f3f] shadow-2xl">
      <CardHeader className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#D4AF37]/15 text-[#D4AF37]">
          {phase === "2fa" ? (
            <ShieldCheck className="h-6 w-6" />
          ) : (
            <UserCog className="h-6 w-6" />
          )}
        </div>
        <CardTitle className="text-2xl">Official Login</CardTitle>
        <CardDescription>
          {phase === "credentials" && "Department officials sign-in"}
          {phase === "2fa" && "Two-factor authentication"}
          {phase === "success" && "Authenticated"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {phase === "credentials" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button onClick={submitCredentials} disabled={busy} className="w-full gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Continue
            </Button>
          </>
        )}

        {phase === "2fa" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="code">Authenticator Code</Label>
              <Input
                id="code"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                className="text-center text-2xl tracking-[0.5em]"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <Button onClick={verify2fa} disabled={busy} className="w-full gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Verify
            </Button>
          </>
        )}

        {phase === "success" && (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 shadow-[0_0_20px_rgba(16,185,129,0.35)]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <p className="text-lg font-semibold">2FA verified</p>
            <p className="text-sm text-muted-foreground">
              Continue with SSO to open the admin console.
            </p>
            <Button
              onClick={() => signIn("keycloak", { redirectTo: "/dashboard/admin" })}
              className="mt-2 w-full gap-2"
            >
              Continue to Console <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground">
          <Link href="/auth" className="hover:underline">
            Other sign-in methods
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
