import type { PermitStatus } from "@/lib/permit-status";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

export interface OverstayView {
  id: string;
  applicantName: string;
  nationality: string;
  entryGate: string;
  exitDate: string;
  daysOverdue: number;
  status: PermitStatus;
}

export interface PermitSearchResult {
  id: string;
  applicantName: string;
  status: PermitStatus;
  nationality: string;
  entryGate: string;
  entryDate: string;
  exitDate: string;
}

export interface Incident {
  id: string;
  permitId?: string;
  location: string;
  nature: string;
  actionTaken: string;
  reportedBy: string;
  createdAt: string;
}

export interface CreateIncidentInput {
  permitId?: string;
  location: string;
  nature: string;
  actionTaken: string;
}

async function req<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`Request failed (HTTP ${res.status}).`);
  return (await res.json()) as T;
}

export function getOverstays(token?: string): Promise<OverstayView[]> {
  return req<OverstayView[]>("/api/v1/enforcement/overstays", token);
}

export function searchPermits(
  q: string,
  token?: string,
): Promise<PermitSearchResult[]> {
  return req<PermitSearchResult[]>(
    `/api/v1/enforcement/search?q=${encodeURIComponent(q)}`,
    token,
  );
}

export function getIncidents(token?: string): Promise<Incident[]> {
  return req<Incident[]>("/api/v1/enforcement/incidents", token);
}

export function createIncident(
  input: CreateIncidentInput,
  token?: string,
): Promise<Incident> {
  return req<Incident>("/api/v1/enforcement/incidents", token, {
    method: "POST",
    body: JSON.stringify(input),
  });
}
