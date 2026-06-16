"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  MoveLeft,
  ScanFace,
  ShieldQuestion,
  Smile,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Phase = "intro" | "scanning" | "verified" | "failed" | "override";

const INSTRUCTIONS = [
  { label: "Blink your eyes", icon: Eye },
  { label: "Turn your head left", icon: MoveLeft },
  { label: "Smile", icon: Smile },
];

export default function FaceVerificationPage() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [step, setStep] = useState(0);
  const [simulateFail, setSimulateFail] = useState(false);

  useEffect(() => {
    if (phase !== "scanning") return;
    setStep(0);
    let i = 0;
    const interval = setInterval(() => {
      i += 1;
      if (i < INSTRUCTIONS.length) {
        setStep(i);
      } else {
        clearInterval(interval);
        setPhase(simulateFail ? "failed" : "verified");
      }
    }, 1300);
    return () => clearInterval(interval);
  }, [phase, simulateFail]);

  const liveText =
    phase === "scanning"
      ? `Liveness step ${step + 1} of ${INSTRUCTIONS.length}: ${INSTRUCTIONS[step].label}`
      : phase === "verified"
        ? "Liveness verification successful."
        : phase === "failed"
          ? "Liveness verification failed."
          : phase === "override"
            ? "Verification manually overridden by official."
            : "Ready to start liveness verification.";

  const StepIcon = INSTRUCTIONS[step].icon;

  return (
    <Card className="w-full max-w-md text-[#001f3f] shadow-2xl">
      <CardHeader className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
          <ScanFace className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl">AI Face Verification</CardTitle>
        <CardDescription>Liveness detection</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Screen-reader live status */}
        <p role="status" aria-live="polite" className="sr-only">
          {liveText}
        </p>

        {phase === "intro" && (
          <>
            <div
              aria-hidden
              className="mx-auto flex h-40 w-40 items-center justify-center rounded-full border-4 border-dashed border-indigo-200 text-indigo-300"
            >
              <ScanFace className="h-16 w-16" />
            </div>
            <ul className="space-y-2 text-sm">
              {INSTRUCTIONS.map(({ label, icon: Icon }) => (
                <li key={label} className="flex items-center gap-2 text-[#001f3f]">
                  <Icon className="h-4 w-4 text-indigo-500" aria-hidden />
                  {label}
                </li>
              ))}
            </ul>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={simulateFail}
                onChange={(e) => setSimulateFail(e.target.checked)}
                className="h-4 w-4 accent-[#001f3f]"
              />
              Simulate a failed liveness check (demo)
            </label>
            <Button
              onClick={() => setPhase("scanning")}
              className="w-full"
              aria-label="Start liveness check"
            >
              Start Liveness Check
            </Button>
          </>
        )}

        {phase === "scanning" && (
          <div className="flex flex-col items-center gap-4 py-2">
            <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-4 border-indigo-500 text-indigo-600">
              <span className="absolute inset-0 animate-ping rounded-full border-4 border-indigo-400 opacity-40" />
              <StepIcon className="h-16 w-16" aria-hidden />
            </div>
            <p className="text-lg font-semibold text-[#001f3f]">
              {INSTRUCTIONS[step].label}
            </p>
            <p className="text-xs text-muted-foreground">
              Step {step + 1} of {INSTRUCTIONS.length}
            </p>
          </div>
        )}

        {phase === "verified" && (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 shadow-[0_0_20px_rgba(16,185,129,0.35)]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <p className="text-lg font-semibold">Verified</p>
            <p className="text-sm text-muted-foreground">
              Liveness confirmed. Identity matched.
            </p>
            <Button asChild className="mt-2 w-full">
              <Link href="/login">Continue to Portal</Link>
            </Button>
          </div>
        )}

        {phase === "failed" && (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
              <XCircle className="h-9 w-9" />
            </div>
            <p className="text-lg font-semibold">Verification Failed</p>
            <p className="text-sm text-muted-foreground">
              We couldn&rsquo;t confirm liveness. Please try again in good
              lighting.
            </p>
            <div className="mt-2 grid w-full gap-2">
              <Button onClick={() => setPhase("intro")} className="w-full">
                Retry
              </Button>
              <Button
                variant="outline"
                onClick={() => setPhase("override")}
                className="w-full gap-2"
              >
                <ShieldQuestion className="h-4 w-4" />
                Manual Override (officials only)
              </Button>
            </div>
          </div>
        )}

        {phase === "override" && (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <ShieldQuestion className="h-9 w-9" />
            </div>
            <p className="text-lg font-semibold">Manually Overridden</p>
            <p className="text-sm text-muted-foreground">
              Verification was manually overridden by an authorised official and
              logged for audit.
            </p>
            <Button asChild className="mt-2 w-full">
              <Link href="/login">Continue to Portal</Link>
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
