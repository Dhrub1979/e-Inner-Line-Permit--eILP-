const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

export interface AnalyticsSummary {
  activeToday: number;
  overstays: number;
  pendingVerifications: number;
  totalPermits: number;
}

export interface CountRow {
  label: string;
  count: number;
}

export interface OverstayRow {
  id: string;
  applicantName: string;
  nationality: string;
  entryGate: string;
  exitDate: string;
  daysOverdue: number;
}

export interface RecentEvent {
  id: string;
  applicantName: string;
  gateId: string;
  direction: string;
  at: string;
}

async function req<T>(path: string, token?: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(`Request failed (HTTP ${res.status}).`);
  return (await res.json()) as T;
}

export const getSummary = (t?: string) =>
  req<AnalyticsSummary>("/api/v1/analytics/summary", t);
export const getApplicationsByDay = (t?: string, days = 30) =>
  req<CountRow[]>(`/api/v1/analytics/applications-by-day?days=${days}`, t);
export const getMonthly = (t?: string, months = 12) =>
  req<CountRow[]>(`/api/v1/analytics/monthly?months=${months}`, t);
export const getStatusBreakdown = (t?: string) =>
  req<CountRow[]>("/api/v1/analytics/status-breakdown", t);
export const getTopGates = (t?: string, limit = 10) =>
  req<CountRow[]>(`/api/v1/analytics/top-gates?limit=${limit}`, t);
export const getOrigins = (t?: string) =>
  req<CountRow[]>("/api/v1/analytics/origins", t);
export const getAnalyticsOverstays = (t?: string) =>
  req<OverstayRow[]>("/api/v1/analytics/overstays", t);
export const getRecentEvents = (t?: string, limit = 10) =>
  req<RecentEvent[]>(`/api/v1/analytics/recent-events?limit=${limit}`, t);
