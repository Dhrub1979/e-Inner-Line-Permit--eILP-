"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Smartphone,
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

type Phase = "mobile" | "otp" | "success";

export default function CitizenLoginPage() {
  const [phase, setPhase] = useState<Phase>("mobile");
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);

  const sendOtp = () => {
    if (!/^\d{10}$/.test(mobile)) {
      toast.error("Enter a valid 10-digit mobile number.");
      return;
    }
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setPhase("otp");
      toast.success("OTP sent (demo code: 123456)");
    }, 700);
  };

  const verifyOtp = () => {
    if (!/^\d{6}$/.test(otp)) {
      toast.error("Enter the 6-digit OTP.");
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
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <Smartphone className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl">Citizen Login</CardTitle>
        <CardDescription>
          {phase === "mobile" && "Sign in with your mobile number"}
          {phase === "otp" && `Enter the OTP sent to +91 ${mobile}`}
          {phase === "success" && "You're verified"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {phase === "mobile" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="mobile">Mobile Number</Label>
              <Input
                id="mobile"
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit number"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <Button onClick={sendOtp} disabled={busy} className="w-full gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Send OTP
            </Button>
          </>
        )}

        {phase === "otp" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="otp">One-Time Password</Label>
              <Input
                id="otp"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                className="text-center text-2xl tracking-[0.5em]"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <Button onClick={verifyOtp} disabled={busy} className="w-full gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Verify &amp; Continue
            </Button>
            <button
              type="button"
              onClick={() => setPhase("mobile")}
              className="flex w-full items-center justify-center gap-1 text-xs text-muted-foreground hover:text-[#001f3f]"
            >
              <ArrowLeft className="h-3 w-3" /> Change number
            </button>
          </>
        )}

        {phase === "success" && (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 shadow-[0_0_20px_rgba(16,185,129,0.35)]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <p className="text-lg font-semibold">Mobile verified</p>
            <p className="text-sm text-muted-foreground">
              Continue with Single Sign-On to open your dashboard.
            </p>
            <Button
              onClick={() => signIn("keycloak", { redirectTo: "/dashboard/citizen" })}
              className="mt-2 w-full gap-2"
            >
              Continue to Portal <ArrowRight className="h-4 w-4" />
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
