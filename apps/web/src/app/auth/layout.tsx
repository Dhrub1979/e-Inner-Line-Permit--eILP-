import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#001f3f] via-[#012a55] to-[#001f3f] p-4 text-white">
      <Link href="/auth" className="mb-6 flex items-center gap-2">
        <ShieldCheck className="h-6 w-6 text-[#D4AF37]" />
        <span className="text-lg font-semibold tracking-wide">
          e-ILP Authentication
        </span>
      </Link>
      {children}
      <p className="mt-6 text-xs text-white/40">
        Demo flows · Government of Arunachal Pradesh
      </p>
    </div>
  );
}
