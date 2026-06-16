import Link from "next/link";
import {
  Fingerprint,
  KeyRound,
  ScanFace,
  Smartphone,
  UserCog,
} from "lucide-react";

const options = [
  {
    href: "/auth/citizen",
    title: "Citizen Login",
    description: "Sign in with your mobile number and OTP.",
    icon: Smartphone,
    accent: "bg-blue-500/15 text-blue-300",
  },
  {
    href: "/auth/official",
    title: "Official Login",
    description: "Username, password and 2-factor authentication.",
    icon: UserCog,
    accent: "bg-[#D4AF37]/15 text-[#D4AF37]",
  },
  {
    href: "/auth/ekyc",
    title: "Aadhaar eKYC",
    description: "DPDP-compliant Aadhaar-based verification.",
    icon: Fingerprint,
    accent: "bg-emerald-500/15 text-emerald-300",
  },
  {
    href: "/auth/face",
    title: "Face Verification",
    description: "AI liveness check with manual override.",
    icon: ScanFace,
    accent: "bg-indigo-500/15 text-indigo-300",
  },
];

export default function AuthIndexPage() {
  return (
    <div className="w-full max-w-2xl">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold">Choose a sign-in method</h1>
        <p className="text-sm text-white/60">
          Identity &amp; verification flows for the e-ILP portal
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {options.map(({ href, title, description, icon: Icon, accent }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-2xl border border-white/10 bg-white/5 p-5 transition-all hover:-translate-y-0.5 hover:border-[#D4AF37]/40 hover:bg-white/10"
          >
            <div
              className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-white/60">{description}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/5 p-4 text-center">
        <p className="mb-2 text-sm text-white/70">
          For the live session, use Single Sign-On.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#D4AF37] hover:underline"
        >
          <KeyRound className="h-4 w-4" /> Continue with Keycloak SSO
        </Link>
      </div>
    </div>
  );
}
