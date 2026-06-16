const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

export interface AuditBlock {
  seq: number;
  action: string;
  timestamp: string;
  actor?: string;
  gateId?: string;
  prevHash: string;
  hash: string;
}

export interface AuditTrail {
  permitId: string;
  applicantName: string;
  blocks: AuditBlock[];
  chainValid: boolean;
}

export interface ChainVerification {
  intact: boolean;
  blocks: number;
  head: string;
  verifiedAt: string;
}

async function req<T>(path: string, token?: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(`Request failed (HTTP ${res.status}).`);
  return (await res.json()) as T;
}

export const getAuditTrail = (id: string, token?: string) =>
  req<AuditTrail>(`/api/v1/audit/permit/${id}`, token);

export const verifyChain = (id: string, token?: string) =>
  req<ChainVerification>(`/api/v1/audit/permit/${id}/verify`, token);
