import type { AwardFlight } from "@/lib/types";
import { latestCaptures, type CaptureRow } from "./capture-store";
import type { AwardDataSource } from "./source";

// Layers real captures over a base source (mock data now, estimates later).
// A fresh capture for a program + date + cabin replaces the base results for
// it: an "available" capture shows its real price, a "none" capture hides them.

const key = (f: { program: string; date: string; cabin: string }) => `${f.program}|${f.date}|${f.cabin}`;

function toFlight(c: CaptureRow): AwardFlight {
  return {
    id: `cap-${c.id}`,
    program: c.program,
    airline: c.airline,
    origin: c.origin,
    destination: c.destination,
    date: c.date,
    cabin: c.cabin,
    points: c.points!,
    taxesFees: c.taxes_fees ?? 0,
    currency: "USD",
    stops: c.stops ?? -1, // -1 = unknown
    durationMin: 0, // unknown
    source: "capture",
    fetchedAt: c.captured_at,
  };
}

export function withCaptures(base: AwardDataSource): AwardDataSource {
  return {
    async searchFlights(q) {
      const [flights, captures] = await Promise.all([base.searchFlights(q), latestCaptures(q)]);
      const captured = new Set(captures.map(key));
      return [
        ...flights.filter((f) => !captured.has(key(f))),
        ...captures.filter((c) => c.status === "available" && c.points).map(toFlight),
      ];
    },
    searchHotels: (q) => base.searchHotels(q),
  };
}
