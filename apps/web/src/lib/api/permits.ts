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
  applicantName: string;
  status: PermitStatus;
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

export interface PermitDetail extends PermitSummary {
  dob: string;
  gender: string;
  nationality: string;
  aadhaarLast4: string;
  sponsorDetails: {
    sponsorName: string;
    sponsorAddress: string;
    relationship: string;
    sponsorContact: string;
  };
  statusHistory: StatusHistoryEntry[];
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
    let message = `Request failed (HTTP ${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === "object" && "message" in body) {
        const m = (body as { message: unknown }).message;
        message = Array.isArray(m) ? m.join(", ") : String(m);
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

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
    `/api/v1/permits/my-applications?page=${page}&limit=${limit}`,
    token,
  );
}

export function getPermit(id: string, token?: string): Promise<PermitDetail> {
  return request<PermitDetail>(`/api/v1/permits/${id}`, token);
}
