import { readFile } from "node:fs/promises";
import path from "node:path";
import type { AwardFlight, HotelAward } from "@/lib/types";
import { daysBetween } from "@/lib/dates";
import type { AwardDataSource, FlightQuery, HotelQuery } from "./source";

// Reads the seeded JSON from data/mock (see scripts/generate-mock-data.mjs).

type Meta = { startDate: string; endDate: string; generatedAt: string };
type FlightFile = { meta: Meta; flights: Omit<AwardFlight, "source" | "fetchedAt">[] };
type HotelFile = {
  meta: Meta;
  hotels: { program: string; hotelName: string; city: string; feesPerNight: number; nightly: (number | null)[] }[];
};

async function load<T>(file: string): Promise<T> {
  const text = await readFile(path.join(process.cwd(), "data/mock", file), "utf8");
  return JSON.parse(text);
}

let flightsPromise: Promise<FlightFile> | undefined;
let hotelsPromise: Promise<HotelFile> | undefined;

export const mockSource: AwardDataSource = {
  async searchFlights(q: FlightQuery) {
    const { meta, flights } = await (flightsPromise ??= load<FlightFile>("flights.json"));
    return flights
      .filter(
        (f) =>
          f.origin === q.origin &&
          f.destination === q.destination &&
          f.date >= q.startDate &&
          f.date <= q.endDate &&
          (!q.cabin || f.cabin === q.cabin),
      )
      .map((f) => ({ ...f, source: "mock", fetchedAt: meta.generatedAt }));
  },

  async searchHotels(q: HotelQuery) {
    const { meta, hotels } = await (hotelsPromise ??= load<HotelFile>("hotels.json"));
    const first = daysBetween(meta.startDate, q.checkIn);
    const nights = daysBetween(q.checkIn, q.checkOut);
    if (first < 0 || nights < 1) return [];

    const results: HotelAward[] = [];
    for (const h of hotels) {
      if (h.city !== q.city) continue;
      const prices = h.nightly.slice(first, first + nights);
      // Only include hotels with award space for every night of the stay.
      if (prices.length < nights || prices.some((p) => p === null)) continue;
      const totalPoints = (prices as number[]).reduce((a, b) => a + b, 0);
      results.push({
        id: h.hotelName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        program: h.program,
        hotelName: h.hotelName,
        city: h.city,
        checkIn: q.checkIn,
        checkOut: q.checkOut,
        pointsPerNight: Math.round(totalPoints / nights),
        totalPoints,
        cashFees: h.feesPerNight * nights,
        source: "mock",
      });
    }
    return results.sort((a, b) => a.totalPoints - b.totalPoints);
  },
};
