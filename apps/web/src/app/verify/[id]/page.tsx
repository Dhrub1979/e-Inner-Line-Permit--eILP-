"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  getPermitVerification,
  type PermitVerification,
} from "@/lib/api/permits";
import { formatDate } from "@/lib/permit-status";
import { StatusBadge } from "@/components/dashboard/status-badge";

export default function VerifyPage() {
  const params = useParams<{ id: string }>();
  const id = String(params.id);
  const [data, setData] = useState<PermitVerification | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPermitVerification(id)
      .then(setData)
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Permit not found"),
      )
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#001f3f] p-6 text-white">
      <div className="mb-6 flex items-center gap-2">
        <ShieldCheck className="h-6 w-6 text-[#D4AF37]" />
        <span className="text-lg font-semibold">e-ILP Permit Verification</span>
      </div>

      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white text-[#001f3f] shadow-2xl">
        {loading ? (
          <div className="flex h-56 items-center justify-center text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Verifying…
          </div>
        ) : error || !data ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
              <XCircle className="h-9 w-9 text-red-600" />
            </div>
            <p className="text-xl font-bold">Not Found</p>
            <p className="text-sm text-muted-foreground">
              {error || "This permit could not be verified."}
            </p>
          </div>
        ) : (
          <>
            {/* GO / STOP banner */}
            <div
              className={`flex flex-col items-center gap-2 p-8 text-white ${
                data.valid ? "bg-emerald-600" : "bg-red-600"
              }`}
            >
              {data.valid ? (
                <CheckCircle2 className="h-14 w-14" />
              ) : (
                <XCircle className="h-14 w-14" />
              )}
              <p className="text-3xl font-black tracking-wide">
                {data.valid ? "GO" : "STOP"}
              </p>
              <p className="text-sm opacity-90">
                {data.valid ? "Valid permit" : "Invalid / expired permit"}
              </p>
            </div>

            <dl className="space-y-2 p-6 text-sm">
              <Row label="Permit No." value={data.id.slice(0, 8).toUpperCase()} />
              <Row label="Holder" value={data.applicantName} />
              <div className="flex items-center justify-between border-b border-border/60 py-1.5">
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <StatusBadge status={data.status} />
                </dd>
              </div>
              <Row label="Valid From" value={formatDate(data.validFrom)} />
              <Row label="Valid To" value={formatDate(data.validTo)} />
              <Row label="Entry Gate" value={data.entryGate} />
            </dl>
          </>
        )}
      </div>

      <p className="mt-6 text-xs text-white/50">
        © Government of Arunachal Pradesh · e-ILP
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 py-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
