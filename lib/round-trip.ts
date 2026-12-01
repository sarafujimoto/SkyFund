import type { AwardDataSource } from "@/lib/data";
import { addDays } from "@/lib/dates";
import type { AwardFlight, Cabin } from "@/lib/types";

export type RoundTripQuery = {
  origin: string;
  destination: string;
  departDate: string;
  returnDate: string;
  flexDays: number; // search departDate ± flexDays and returnDate ± flexDays
  cabin?: Cabin;
};

const byPoints = (a: AwardFlight, b: AwardFlight) =>
  a.points - b.points || a.taxesFees - b.taxesFees || a.date.localeCompare(b.date);

// Two one-way searches (that is how award data comes back), shown as one round trip.
export async function searchRoundTrip(source: AwardDataSource, q: RoundTripQuery) {
  const [outbound, inbound] = await Promise.all([
    source.searchFlights({
      origin: q.origin,
      destination: q.destination,
      startDate: addDays(q.departDate, -q.flexDays),
      endDate: addDays(q.departDate, q.flexDays),
      cabin: q.cabin,
    }),
    source.searchFlights({
      origin: q.destination,
      destination: q.origin,
      startDate: addDays(q.returnDate, -q.flexDays),
      endDate: addDays(q.returnDate, q.flexDays),
      cabin: q.cabin,
    }),
  ]);
  return { outbound: outbound.sort(byPoints), inbound: inbound.sort(byPoints) };
}

// Cheapest return flight that leaves after the outbound date.
export function cheapestReturnAfter(inbound: AwardFlight[], outDate: string) {
  return inbound.find((f) => f.date > outDate); // inbound is sorted by points
}

// Cheapest valid outbound + return combination by total points.
export function cheapestPair(outbound: AwardFlight[], inbound: AwardFlight[]) {
  let best: [AwardFlight, AwardFlight] | undefined;
  for (const out of outbound) {
    const ret = cheapestReturnAfter(inbound, out.date);
    if (ret && (!best || out.points + ret.points < best[0].points + best[1].points)) {
      best = [out, ret];
    }
  }
  return best;
}

// Totals for a pair of flights, with points broken down by program
// (points in different programs are not interchangeable).
export function tripTotals(flights: AwardFlight[]) {
  const byProgram = new Map<string, number>();
  for (const f of flights) byProgram.set(f.program, (byProgram.get(f.program) ?? 0) + f.points);
  return {
    points: flights.reduce((sum, f) => sum + f.points, 0),
    fees: flights.reduce((sum, f) => sum + f.taxesFees, 0),
    byProgram: [...byProgram].map(([program, points]) => ({ program, points })),
  };
}
