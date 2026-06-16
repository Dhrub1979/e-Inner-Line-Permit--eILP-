import Link from "next/link";
import {
  ArrowRight,
  Clock,
  FileCheck2,
  MapPinned,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const features = [
  {
    icon: FileCheck2,
    title: "Simple Applications",
    description: "A guided, multi-step form makes applying effortless.",
  },
  {
    icon: Clock,
    title: "Real-time Tracking",
    description: "Follow your permit from submission to approval, live.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by Design",
    description: "Government-grade SSO and encrypted personal data.",
  },
];

export default function Home() {
  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#001f3f] text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#D4AF37]/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-[#D4AF37]/10 blur-3xl"
        />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center px-4 py-20 text-center sm:px-6 sm:py-28">
          <Badge variant="secondary" className="mb-5">
            Government of Arunachal Pradesh
          </Badge>
          <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl">
            Inner Line Permits,{" "}
            <span className="text-[#D4AF37]">simplified.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base text-white/75 sm:text-lg">
            Apply, track, and manage your Inner Line Permit online — fast,
            transparent, and secure.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="gap-2">
              <Link href="/apply">
                Apply for Permit
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="gap-2"
            >
              <Link href="/dashboard/citizen">
                <MapPinned className="h-4 w-4" />
                Track Applications
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <Card
              key={title}
              className="border-border/70 transition-all hover:-translate-y-1 hover:shadow-lg"
            >
              <CardHeader>
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-[#001f3f]/5 text-[#001f3f]">
                  <Icon className="h-6 w-6" />
                </div>
                <CardTitle className="text-xl text-[#001f3f]">
                  {title}
                </CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
