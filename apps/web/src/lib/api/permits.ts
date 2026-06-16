import type { PermitStatus, StatusHistoryEntry } from "@/lib/permit-status";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

export interface CreatePermitInput {
  applicantName: string;
  dob: string;
  gender: string;
  nationality: string;
  aadhaarNumber: string;
  travelDetails: {
    entryDate: string;
    exitDate: string;
    purpose: string;
    entryGate: string;
  };
  sponsorDetails: {
    sponsorName: string;
    sponsorAddress: string;
    relationship: string;
    sponsorContact: string;
  };
}

export interface PermitSummary {
  id: string;
  userId: string;
  applicantName: string;
  status: PermitStatus;
  watchlistHit: boolean;
  nationality: string;
  createdAt: string;
  updatedAt: string;
  travelDetails: {
    entryDate: string;
    exitDate: string;
    purpose: string;
    entryGate: string;
  };
}

export interface PaginatedPermits {
  data: PermitSummary[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface PermitDocument {
  id: string;
  category: string;
  fileName: string;
  contentType: string;
  size: number;
  uploadedAt: string;
}

export interface PermitDetail extends PermitSummary {
  dob: string;
  gender: string;
  aadhaarLast4: string;
  sponsorDetails: {
    sponsorName: string;
    sponsorAddress: string;
    relationship: string;
    sponsorContact: string;
  };
  statusHistory: StatusHistoryEntry[];
  documents: PermitDocument[];
}

export interface PermitVerification {
  id: string;
  applicantName: string;
  status: PermitStatus;
  valid: boolean;
  validFrom: string;
  validTo: string;
  entryGate: string;
}

export interface PermitStats {
  totalToday: number;
  pendingReview: number;
  approved: number;
  rejected: number;
}

export type ReviewDecision = "MARK_UNDER_REVIEW" | "APPROVE" | "REJECT";
export type PoliceResult = "CLEAR" | "FLAG" | "REJECT";

export interface PermitFilters {
  page?: number;
  limit?: number;
  status?: PermitStatus;
  gate?: string;
  nationality?: string;
  fromDate?: string;
  toDate?: string;
}

async function request<T>(
  path: string,
  token?: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Your session has expired. Please sign in again.");
    }
    if (response.status === 403) {
      throw new Error("You do not have permission to perform this action.");
    }
    let message = `Request failed (HTTP ${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === "object" && "message" in body) {
        const m = (body as { message: unknown }).message;
        message = Array.isArray(m) ? m.join(", ") : String(m);
      }
    } catch {
      // keep default
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

/* ------------------------------- Citizen ------------------------------- */

export function createPermit(
  input: CreatePermitInput,
  token?: string,
): Promise<PermitSummary> {
  return request<PermitSummary>("/api/v1/permits", token, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getMyApplications(
  token?: string,
  page = 1,
  limit = 10,
): Promise<PaginatedPermits> {
  return request<PaginatedPermits>(
    `/api/v1/permits/my-applications${toQuery({ page, limit })}`,
    token,
  );
}

export function getPermit(id: string, token?: string): Promise<PermitDetail> {
  return request<PermitDetail>(`/api/v1/permits/${id}`, token);
}

export async function uploadPermitDocument(
  permitId: string,
  file: File,
  category: "passport" | "photo" | "supporting",
  token?: string,
): Promise<PermitDetail> {
  const form = new FormData();
  form.append("file", file);
  form.append("category", category);
  const response = await fetch(
    `${API_URL}/api/v1/permits/${permitId}/documents`,
    {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    },
  );
  if (!response.ok) {
    throw new Error(`Upload failed (HTTP ${response.status}).`);
  }
  return (await response.json()) as PermitDetail;
}

export function getDocumentUrl(
  permitId: string,
  docId: string,
  token?: string,
): Promise<{ url: string }> {
  return request<{ url: string }>(
    `/api/v1/permits/${permitId}/documents/${docId}/url`,
    token,
  );
}

/** Public — no auth (QR-scan verification). */
export function getPermitVerification(id: string): Promise<PermitVerification> {
  return request<PermitVerification>(`/api/v1/permits/${id}/verify`);
}

/* -------------------------------- Admin -------------------------------- */

export function getPermitStats(token?: string): Promise<PermitStats> {
  return request<PermitStats>("/api/v1/permits/stats", token);
}

export function listPermits(
  filters: PermitFilters,
  token?: string,
): Promise<PaginatedPermits> {
  return request<PaginatedPermits>(
    `/api/v1/permits${toQuery({ ...filters })}`,
    token,
  );
}

export function reviewPermit(
  id: string,
  decision: ReviewDecision,
  remarks: string | undefined,
  token?: string,
): Promise<PermitDetail> {
  return request<PermitDetail>(`/api/v1/permits/${id}/review`, token, {
    method: "PATCH",
    body: JSON.stringify({ decision, remarks }),
  });
}

export function bulkApprovePermits(
  ids: string[],
  token?: string,
  remarks?: string,
): Promise<{ approved: number }> {
  return request<{ approved: number }>("/api/v1/permits/bulk-approve", token, {
    method: "POST",
    body: JSON.stringify({ ids, remarks }),
  });
}

/* ------------------------------- Police -------------------------------- */

export function getPoliceQueue(
  token?: string,
  page = 1,
  limit = 10,
): Promise<PaginatedPermits> {
  return request<PaginatedPermits>(
    `/api/v1/permits/police-queue${toQuery({ page, limit })}`,
    token,
  );
}

export function submitPoliceVerification(
  id: string,
  result: PoliceResult,
  remarks: string,
  token?: string,
): Promise<PermitDetail> {
  return request<PermitDetail>(`/api/v1/permits/${id}/police`, token, {
    method: "PATCH",
    body: JSON.stringify({ result, remarks }),
  });
}
