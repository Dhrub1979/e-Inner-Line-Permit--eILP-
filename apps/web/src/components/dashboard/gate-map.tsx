"use client";

import { GATES, type GateStatus } from "@/lib/gates";

// Approximate bounding box of Arunachal Pradesh.
const BOUNDS = { minLng: 91.4, maxLng: 97.6, minLat: 26.6, maxLat: 29.4 };

const DOT: Record<GateStatus, string> = {
  online: "bg-emerald-500",
  offline: "bg-red-500",
  alert: "bg-amber-400",
};

function project(lat: number, lng: number) {
  const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100;
  const y = (1 - (lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100;
  return { x, y };
}

export function GateMap() {
  return (
    <div>
      <div className="relative aspect-[2/1] w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#001f3f] via-[#01346a] to-[#001f3f] ring-1 ring-white/10">
        <span className="absolute left-3 top-2 text-xs font-semibold uppercase tracking-widest text-white/40">
          Arunachal Pradesh · 25 gates
        </span>
        {GATES.map((g) => {
          const { x, y } = project(g.lat, g.lng);
          return (
            <span
              key={g.id}
              title={`${g.name} · ${g.district} · ${g.status}`}
              style={{ left: `${x}%`, top: `${y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <span className="relative flex h-3 w-3">
                {g.status === "alert" && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-70" />
                )}
                <span
                  className={`relative inline-flex h-3 w-3 rounded-full ring-2 ring-white/40 ${DOT[g.status]}`}
                />
              </span>
            </span>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <Legend color="bg-emerald-500" label="Online" />
        <Legend color="bg-amber-400" label="Alert" />
        <Legend color="bg-red-500" label="Offline" />
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      {label}
    </span>
  );
}
