import { z } from "zod";

/* ----------------------------- Option lists ------------------------------ */

export const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
] as const;

export const PURPOSE_OPTIONS = [
  "Tourism",
  "Business",
  "Employment",
  "Education",
  "Medical",
  "Official",
  "Other",
] as const;

export const ENTRY_GATE_OPTIONS = [
  "Hollongi (Itanagar)",
  "Banderdewa",
  "Bhalukpong",
  "Ruksin",
  "Bomdila",
  "Tezu",
  "Roing",
  "Pasighat",
] as const;

export const RELATIONSHIP_OPTIONS = [
  "Family",
  "Friend",
  "Employer",
  "Colleague",
  "Government Official",
  "Other",
] as const;

/* ----------------------------- Step schemas ------------------------------ */

export const personalDetailsSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  dateOfBirth: z
    .string()
    .min(1, "Date of birth is required")
    .refine((value) => {
      const date = new Date(value);
      return !Number.isNaN(date.getTime()) && date < new Date();
    }, "Enter a valid date in the past"),
  gender: z.string().min(1, "Please select a gender"),
  nationality: z.string().trim().min(2, "Nationality is required"),
  aadhaarNumber: z
    .string()
    .regex(/^\d{12}$/, "Aadhaar number must be exactly 12 digits"),
});

export const travelDetailsSchema = z.object({
  entryDate: z.string().min(1, "Entry date is required"),
  exitDate: z.string().min(1, "Exit date is required"),
  purpose: z.string().min(1, "Please select a purpose of visit"),
  entryGate: z.string().min(1, "Please select an entry gate"),
});

export const sponsorDetailsSchema = z.object({
  sponsorName: z.string().trim().min(2, "Sponsor name is required"),
  sponsorAddress: z.string().trim().min(5, "Sponsor address is required"),
  relationship: z.string().min(1, "Please select a relationship"),
  sponsorContact: z
    .string()
    .regex(/^[0-9+\-\s]{7,15}$/, "Enter a valid contact number"),
});

const fileListField = (message: string) =>
  z
    .custom<FileList>()
    .refine(
      (files) =>
        typeof FileList !== "undefined" &&
        files instanceof FileList &&
        files.length > 0,
      message,
    );

export const documentsSchema = z.object({
  passport: fileListField("Passport / ID proof is required"),
  photo: fileListField("A passport-size photo is required"),
});

/* ----------------------------- Combined schema --------------------------- */

export const permitApplicationSchema = z
  .object({
    ...personalDetailsSchema.shape,
    ...travelDetailsSchema.shape,
    ...sponsorDetailsSchema.shape,
    ...documentsSchema.shape,
  })
  .refine(
    (data) => {
      if (!data.entryDate || !data.exitDate) return true;
      return new Date(data.exitDate) >= new Date(data.entryDate);
    },
    { path: ["exitDate"], message: "Exit date cannot be before the entry date" },
  );

export type PermitApplicationValues = z.infer<typeof permitApplicationSchema>;

export type PersistedPermitData = Omit<
  PermitApplicationValues,
  "passport" | "photo"
>;
