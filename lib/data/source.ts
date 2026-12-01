import type { AwardFlight, Cabin, HotelAward } from "@/lib/types";

// One-way search over an inclusive date range. Mirrors the Seats.aero
// search endpoint (origin, destination, start/end date, cabin) so a
// Seats.aero implementation can drop in behind this interface.
export type FlightQuery = {
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  cabin?: Cabin;
};

export type HotelQuery = {
  city: string;
  checkIn: string;
  checkOut: string;
};

export interface AwardDataSource {
  searchFlights(query: FlightQuery): Promise<AwardFlight[]>;
  searchHotels(query: HotelQuery): Promise<HotelAward[]>;
}
