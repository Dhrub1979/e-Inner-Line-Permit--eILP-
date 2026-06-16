"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowRight,
  BadgeCheck,
  Fingerprint,
  Loader2,
  UserRound,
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

type Phase = "input" | "otp" | "success";

export default function EkycPage() {
  const [phase, setPhase] = useState<Phase>("input");
  const [aadhaar, setAadhaar] = useState("");
  const [consent, setConsent] = useState(false);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);

  const masked = `XXXX XXXX ${aadhaar.slice(-4)}`;
  const canSend = /^\d{12}$/.test(aadhaar) && consent;

  const sendOtp = () => {
    if (!canSend) return;
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setPhase("otp");
      toast.success("OTP sent to Aadhaar-linked mobile (demo: 123456)");
    }, 800);
  };

  const verify = () => {
    if (!/^\d{6}$/.test(otp)) {
      toast.error("Enter the 6-digit OTP.");
      return;
    }
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setPhase("success");
    }, 800);
  };

  return (
    <Card className="w-full max-w-md text-[#001f3f] shadow-2xl">
      <CardHeader className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <Fingerprint className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl">Aadhaar eKYC</CardTitle>
        <CardDescription>
          {phase === "input" && "Verify your identity via Aadhaar"}
          {phase === "otp" && `OTP sent to mobile linked with ${masked}`}
          {phase === "success" && "Verification successful"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {phase === "input" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="aadhaar">Aadhaar Number</Label>
              <Input
                id="aadhaar"
                inputMode="numeric"
                maxLength={12}
                placeholder="12-digit Aadhaar"
                value={aadhaar}
                onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, ""))}
              />
              {aadhaar.length === 12 && (
                <p className="text-xs text-muted-foreground">
                  Will verify:{" "}
                  <span className="font-mono font-medium text-[#001f3f]">
                    {masked}
                  </span>
                </p>
              )}
            </div>

            <label className="flex items-start gap-2 rounded-md bg-slate-50 p-3 text-sm">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#001f3f]"
              />
              <span className="text-muted-foreground">
                I consent to Aadhaar-based verification as per the DPDP Act 2023.
              </span>
            </label>

            <Button
              onClick={sendOtp}
              disabled={!canSend || busy}
              className="w-full gap-2"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Send OTP
            </Button>
          </>
        )}

        {phase === "otp" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="ekyc-otp">One-Time Password</Label>
              <Input
                id="ekyc-otp"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                className="text-center text-2xl tracking-[0.5em]"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <Button onClick={verify} disabled={busy} className="w-full gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Verify Aadhaar
            </Button>
          </>
        )}

        {phase === "success" && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-slate-300 ring-2 ring-emerald-200">
                <UserRound className="h-8 w-8" />
              </div>
              <div>
                <p className="flex items-center gap-1.5 font-semibold text-emerald-700">
                  <BadgeCheck className="h-4 w-4" /> Verified
                </p>
                <p className="text-sm font-medium text-[#001f3f]">Asha Devi</p>
                <p className="font-mono text-xs text-muted-foreground">
                  {masked}
                </p>
              </div>
            </div>
            <Button asChild className="w-full gap-2">
              <Link href="/auth/face">
                Proceed to Face Verification <ArrowRight className="h-4 w-4" />
              </Link>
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
