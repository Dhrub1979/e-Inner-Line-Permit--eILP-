"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Controller,
  useForm,
  type DefaultValues,
  type SubmitHandler,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Loader2,
  Plane,
  Send,
  ShieldCheck,
  Upload,
  User,
  Users,
} from "lucide-react";

import {
  ENTRY_GATE_OPTIONS,
  GENDER_OPTIONS,
  PURPOSE_OPTIONS,
  RELATIONSHIP_OPTIONS,
  permitApplicationSchema,
  type PermitApplicationValues,
  type PersistedPermitData,
} from "@/lib/validations/permit";
import { usePermitApplicationStore } from "@/lib/stores/permit-application.store";
import { createPermit, uploadPermitDocument } from "@/lib/api/permits";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STEPS = [
  { title: "Personal", description: "Your details", icon: User },
  { title: "Travel", description: "Trip details", icon: Plane },
  { title: "Sponsor", description: "Local sponsor", icon: Users },
  { title: "Documents", description: "Uploads", icon: Upload },
  { title: "Review", description: "Confirm & submit", icon: ClipboardCheck },
] as const;

const STEP_FIELDS: (keyof PermitApplicationValues)[][] = [
  ["fullName", "dateOfBirth", "gender", "nationality", "aadhaarNumber"],
  ["entryDate", "exitDate", "purpose", "entryGate"],
  ["sponsorName", "sponsorAddress", "relationship", "sponsorContact"],
  ["passport", "photo"],
];

const DEFAULT_VALUES: DefaultValues<PermitApplicationValues> = {
  fullName: "",
  dateOfBirth: "",
  gender: "",
  nationality: "Indian",
  aadhaarNumber: "",
  entryDate: "",
  exitDate: "",
  purpose: "",
  entryGate: "",
  sponsorName: "",
  sponsorAddress: "",
  relationship: "",
  sponsorContact: "",
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm font-medium text-red-600">{message}</p>;
}

export default function ApplyPage() {
  const { data: session } = useSession();
  const step = usePermitApplicationStore((s) => s.step);
  const setStep = usePermitApplicationStore((s) => s.setStep);
  const setData = usePermitApplicationStore((s) => s.setData);
  const resetStore = usePermitApplicationStore((s) => s.reset);

  const [hydrated, setHydrated] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [reference, setReference] = useState("");
  const [applicantName, setApplicantName] = useState("");

  const form = useForm<PermitApplicationValues>({
    resolver: zodResolver(permitApplicationSchema),
    defaultValues: DEFAULT_VALUES,
    mode: "onTouched",
  });
  const { register, control, formState } = form;
  const { errors } = formState;

  useEffect(() => {
    const persisted = usePermitApplicationStore.getState().data;
    form.reset({ ...DEFAULT_VALUES, ...persisted });
    setHydrated(true);
  }, [form]);

  useEffect(() => {
    const subscription = form.watch((values) => {
      const persisted: Partial<PersistedPermitData> = {
        fullName: values.fullName,
        dateOfBirth: values.dateOfBirth,
        gender: values.gender,
        nationality: values.nationality,
        aadhaarNumber: values.aadhaarNumber,
        entryDate: values.entryDate,
        exitDate: values.exitDate,
        purpose: values.purpose,
        entryGate: values.entryGate,
        sponsorName: values.sponsorName,
        sponsorAddress: values.sponsorAddress,
        relationship: values.relationship,
        sponsorContact: values.sponsorContact,
      };
      setData(persisted);
    });
    return () => subscription.unsubscribe();
  }, [form, setData]);

  const progress = ((step + 1) / STEPS.length) * 100;

  const handleNext = async () => {
    const fields = STEP_FIELDS[step];
    const valid = fields ? await form.trigger(fields) : true;
    if (valid) setStep(Math.min(step + 1, STEPS.length - 1));
  };

  const handleBack = () => setStep(Math.max(step - 1, 0));

  const onSubmit: SubmitHandler<PermitApplicationValues> = async (values) => {
    try {
      const permit = await createPermit(
        {
          applicantName: values.fullName,
          dob: values.dateOfBirth,
          gender: values.gender,
          nationality: values.nationality,
          aadhaarNumber: values.aadhaarNumber,
          travelDetails: {
            entryDate: values.entryDate,
            exitDate: values.exitDate,
            purpose: values.purpose,
            entryGate: values.entryGate,
          },
          sponsorDetails: {
            sponsorName: values.sponsorName,
            sponsorAddress: values.sponsorAddress,
            relationship: values.relationship,
            sponsorContact: values.sponsorContact,
          },
        },
        session?.accessToken,
      );
      // Upload documents to MinIO (best-effort; submission already succeeded).
      try {
        const passport = values.passport?.[0];
        const photo = values.photo?.[0];
        if (passport)
          await uploadPermitDocument(permit.id, passport, "passport", session?.accessToken);
        if (photo)
          await uploadPermitDocument(permit.id, photo, "photo", session?.accessToken);
      } catch {
        toast.warning("Documents could not be uploaded — you can add them later.");
      }
      setApplicantName(values.fullName);
      setReference(permit.id);
      setSubmitted(true);
      resetStore();
      toast.success("Application submitted successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    }
  };

  const startNewApplication = () => {
    form.reset(DEFAULT_VALUES);
    resetStore();
    setSubmitted(false);
    setReference("");
    setStep(0);
  };

  const header = (
    <header className="bg-[#001f3f] text-white">
      <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4 sm:px-6">
        <Link
          href="/dashboard/citizen"
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/15"
        >
          <ShieldCheck className="h-5 w-5 text-[#D4AF37]" />
        </Link>
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
            e-ILP Portal
          </p>
          <h1 className="text-lg font-semibold leading-none">
            Apply for Inner Line Permit
          </h1>
        </div>
      </div>
    </header>
  );

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-background">
        {header}
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading application…
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
        {header}
        <main className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center sm:px-6">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 shadow-[0_0_24px_rgba(16,185,129,0.4)]">
            <CheckCircle2 className="h-9 w-9 text-emerald-600" />
          </div>
          <h2 className="text-3xl font-bold text-[#001f3f]">
            Application submitted
          </h2>
          <p className="mt-2 max-w-md text-muted-foreground">
            Thank you{applicantName ? `, ${applicantName}` : ""}. Your Inner Line
            Permit application has been received and is pending review.
          </p>
          <div className="mt-6 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/5 px-6 py-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Reference number
            </p>
            <p className="font-mono text-sm font-semibold text-[#001f3f]">
              {reference}
            </p>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild>
              <Link href="/dashboard/citizen">Track my applications</Link>
            </Button>
            <Button variant="outline" onClick={startNewApplication}>
              New application
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const values = form.getValues();
  const genderLabel =
    GENDER_OPTIONS.find((g) => g.value === values.gender)?.label ?? "—";
  const passportName = form.getValues("passport")?.[0]?.name;
  const photoName = form.getValues("photo")?.[0]?.name;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/40">
      {header}

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm">
            <span className="font-medium text-[#001f3f]">
              Step {step + 1} of {STEPS.length}: {STEPS[step].title}
            </span>
            <span className="text-muted-foreground">
              {Math.round(progress)}% complete
            </span>
          </div>
          <Progress value={progress} />
          <ol className="grid grid-cols-5 gap-2">
            {STEPS.map((s, index) => {
              const Icon = s.icon;
              const isActive = index === step;
              const isDone = index < step;
              return (
                <li key={s.title} className="flex flex-col items-center gap-1.5">
                  <div
                    className={[
                      "flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors",
                      isActive
                        ? "border-[#D4AF37] bg-[#D4AF37] text-[#001f3f]"
                        : isDone
                          ? "border-[#001f3f] bg-[#001f3f] text-white"
                          : "border-border bg-white text-muted-foreground",
                    ].join(" ")}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </div>
                  <span
                    className={[
                      "hidden text-center text-xs sm:block",
                      isActive
                        ? "font-semibold text-[#001f3f]"
                        : "text-muted-foreground",
                    ].join(" ")}
                  >
                    {s.title}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        <Card className="border-white/60 bg-white/80 shadow-xl backdrop-blur-sm">
          <CardContent className="p-6 sm:p-8">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-[#001f3f]">
                  {STEPS[step].title} Details
                </h2>
                <p className="text-sm text-muted-foreground">
                  {STEPS[step].description}
                </p>
              </div>

              {step === 0 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      placeholder="As per Aadhaar"
                      {...register("fullName")}
                    />
                    <FieldError message={errors.fullName?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="dateOfBirth">Date of Birth</Label>
                    <Input id="dateOfBirth" type="date" {...register("dateOfBirth")} />
                    <FieldError message={errors.dateOfBirth?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Gender</Label>
                    <Controller
                      control={control}
                      name="gender"
                      render={({ field }) => (
                        <Select
                          value={field.value || undefined}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select gender" />
                          </SelectTrigger>
                          <SelectContent>
                            {GENDER_OPTIONS.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <FieldError message={errors.gender?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="nationality">Nationality</Label>
                    <Input id="nationality" {...register("nationality")} />
                    <FieldError message={errors.nationality?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="aadhaarNumber">Aadhaar Number</Label>
                    <Input
                      id="aadhaarNumber"
                      inputMode="numeric"
                      maxLength={12}
                      placeholder="12-digit number"
                      {...register("aadhaarNumber")}
                    />
                    <FieldError message={errors.aadhaarNumber?.message} />
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="entryDate">Entry Date</Label>
                    <Input id="entryDate" type="date" {...register("entryDate")} />
                    <FieldError message={errors.entryDate?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="exitDate">Exit Date</Label>
                    <Input id="exitDate" type="date" {...register("exitDate")} />
                    <FieldError message={errors.exitDate?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Purpose of Visit</Label>
                    <Controller
                      control={control}
                      name="purpose"
                      render={({ field }) => (
                        <Select
                          value={field.value || undefined}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select purpose" />
                          </SelectTrigger>
                          <SelectContent>
                            {PURPOSE_OPTIONS.map((o) => (
                              <SelectItem key={o} value={o}>
                                {o}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <FieldError message={errors.purpose?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Entry Gate</Label>
                    <Controller
                      control={control}
                      name="entryGate"
                      render={({ field }) => (
                        <Select
                          value={field.value || undefined}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select entry gate" />
                          </SelectTrigger>
                          <SelectContent>
                            {ENTRY_GATE_OPTIONS.map((o) => (
                              <SelectItem key={o} value={o}>
                                {o}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <FieldError message={errors.entryGate?.message} />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="sponsorName">Sponsor Name</Label>
                    <Input id="sponsorName" {...register("sponsorName")} />
                    <FieldError message={errors.sponsorName?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Relationship</Label>
                    <Controller
                      control={control}
                      name="relationship"
                      render={({ field }) => (
                        <Select
                          value={field.value || undefined}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select relationship" />
                          </SelectTrigger>
                          <SelectContent>
                            {RELATIONSHIP_OPTIONS.map((o) => (
                              <SelectItem key={o} value={o}>
                                {o}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <FieldError message={errors.relationship?.message} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="sponsorAddress">Sponsor Address</Label>
                    <Textarea
                      id="sponsorAddress"
                      placeholder="Full local address"
                      {...register("sponsorAddress")}
                    />
                    <FieldError message={errors.sponsorAddress?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sponsorContact">Contact Number</Label>
                    <Input
                      id="sponsorContact"
                      inputMode="tel"
                      placeholder="e.g. +91 98765 43210"
                      {...register("sponsorContact")}
                    />
                    <FieldError message={errors.sponsorContact?.message} />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <Label htmlFor="passport">Passport / ID Proof</Label>
                    <Input
                      id="passport"
                      type="file"
                      accept="image/*,application/pdf"
                      {...register("passport")}
                    />
                    <FieldError message={errors.passport?.message?.toString()} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="photo">Passport-size Photo</Label>
                    <Input
                      id="photo"
                      type="file"
                      accept="image/*"
                      {...register("photo")}
                    />
                    <FieldError message={errors.photo?.message?.toString()} />
                  </div>
                  <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Note: uploaded files are not saved if you refresh — please
                    re-select them before submitting.
                  </p>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-6">
                  <ReviewSection
                    title="Personal Details"
                    rows={[
                      ["Full Name", values.fullName],
                      ["Date of Birth", values.dateOfBirth],
                      ["Gender", genderLabel],
                      ["Nationality", values.nationality],
                      ["Aadhaar Number", values.aadhaarNumber],
                    ]}
                  />
                  <ReviewSection
                    title="Travel Details"
                    rows={[
                      ["Entry Date", values.entryDate],
                      ["Exit Date", values.exitDate],
                      ["Purpose", values.purpose],
                      ["Entry Gate", values.entryGate],
                    ]}
                  />
                  <ReviewSection
                    title="Sponsor Details"
                    rows={[
                      ["Sponsor Name", values.sponsorName],
                      ["Relationship", values.relationship],
                      ["Address", values.sponsorAddress],
                      ["Contact", values.sponsorContact],
                    ]}
                  />
                  <ReviewSection
                    title="Documents"
                    rows={[
                      ["Passport / ID", passportName ?? "Not uploaded"],
                      ["Photo", photoName ?? "Not uploaded"],
                    ]}
                  />
                </div>
              )}

              <div className="flex items-center justify-between border-t border-border pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBack}
                  disabled={step === 0}
                  className="gap-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>

                {step < STEPS.length - 1 ? (
                  <Button type="button" onClick={handleNext} className="gap-2">
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={formState.isSubmitting}
                    className="gap-2 bg-[#001f3f] hover:bg-[#001f3f]/90"
                  >
                    {formState.isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Submit Application
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

function ReviewSection({
  title,
  rows,
}: {
  title: string;
  rows: [string, string | undefined][];
}) {
  return (
    <div className="rounded-lg border border-border bg-white/60 p-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[#001f3f]">
        <FileText className="h-4 w-4 text-[#D4AF37]" />
        {title}
      </h3>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium text-[#001f3f]">
              {value && value.length > 0 ? value : "—"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
