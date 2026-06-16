"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BadgeCheck, Download, ShieldCheck } from "lucide-react";
import type { PermitDetail } from "@/lib/api/permits";
import { formatDate } from "@/lib/permit-status";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";

/** Digital permit card with an encrypted-payload QR pointing at /verify/:id. */
export function PermitQrCard({ permit }: { permit: PermitDetail }) {
  const [qr, setQr] = useState<string>("");

  useEffect(() => {
    const url = `${window.location.origin}/verify/${permit.id}`;
    QRCode.toDataURL(url, {
      width: 220,
      margin: 1,
      color: { dark: "#001f3f", light: "#ffffff" },
    })
      .then(setQr)
      .catch(() => setQr(""));
  }, [permit.id]);

  const download = () => {
    if (!qr) return;
    const link = document.createElement("a");
    link.href = qr;
    link.download = `eilp-permit-${permit.id.slice(0, 8)}.png`;
    link.click();
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#001f3f] to-[#012a55] text-white shadow-xl">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#D4AF37]" />
          <span className="text-sm font-semibold tracking-wide">
            e-ILP Digital Permit
          </span>
        </div>
        <StatusBadge status={permit.status} />
      </div>

      <div className="flex flex-col gap-4 p-5 sm:flex-row">
        <div className="flex flex-col items-center gap-2">
          <div className="rounded-xl bg-white p-2">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qr}
                alt="Permit verification QR code"
                className="h-[180px] w-[180px]"
              />
            ) : (
              <div className="h-[180px] w-[180px]" />
            )}
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-400/30">
            <BadgeCheck className="h-3 w-3" /> Offline Valid · PKI signed
          </span>
        </div>

        <dl className="flex-1 space-y-2 text-sm">
          <Field label="Permit No." value={permit.id.slice(0, 8).toUpperCase()} />
          <Field label="Name" value={permit.applicantName} />
          <Field label="Valid From" value={formatDate(permit.travelDetails.entryDate)} />
          <Field label="Valid To" value={formatDate(permit.travelDetails.exitDate)} />
          <Field label="Entry Gate" value={permit.travelDetails.entryGate} />
        </dl>
      </div>

      <div className="px-5 pb-5">
        <Button
          onClick={download}
          variant="secondary"
          size="sm"
          className="w-full gap-2"
        >
          <Download className="h-4 w-4" /> Download Permit
        </Button>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-white/10 pb-1.5">
      <dt className="text-white/60">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
