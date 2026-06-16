import type { PermitStatus } from "@/lib/permit-status";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

export type GateDirection = "ENTRY" | "EXIT";

export interface GateScanResult {
  decision: "GO" | "STOP";
  reason?: string;
  permitId?: string;
  applicantName?: string;
  status?: PermitStatus;
  validFrom?: string;
  validTo?: string;
  entryGate?: string;
  direction?: GateDirection;
  entryCount: number;
  exitCount: number;
}

export interface GateEventView {
  id: string;
  permitId: string;
  applicantName: string;
  gateId: string;
  direction: GateDirection;
  at: string;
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

export function scanGate(
  permitId: string,
  gateId: string,
  direction: GateDirection,
  token?: string,
): Promise<GateScanResult> {
  return req<GateScanResult>("/api/v1/gate/scan", token, {
    method: "POST",
    body: JSON.stringify({ permitId, gateId, direction }),
  });
}

export function getGateEvents(token?: string): Promise<GateEventView[]> {
  return req<GateEventView[]>("/api/v1/gate/events", token);
}

export function getPermitMovements(
  permitId: string,
  token?: string,
): Promise<GateEventView[]> {
  return req<GateEventView[]>(`/api/v1/gate/events/${permitId}`, token);
}
