export type Cabin = "economy" | "premium" | "business" | "first";

export const CABIN_LABELS: Record<Cabin, string> = {
  economy: "Economy",
  premium: "Premium economy",
  business: "Business",
  first: "First",
};

// Dates are "YYYY-MM-DD" strings throughout.
export type AwardFlight = {
  id: string;
  program: string; // loyalty program that books it, e.g. "United MileagePlus"
  airline: string; // operating airline
  origin: string;
  destination: string;
  date: string;
  cabin: Cabin;
  points: number;
  taxesFees: number;
  currency: string; // currency of taxesFees
  stops: number;
  durationMin: number;
  source: string; // "mock" | "seats.aero"
  fetchedAt: string;
};

export type HotelAward = {
  id: string;
  program: string;
  hotelName: string;
  city: string; // airport code of the city, e.g. "NRT"
  checkIn: string;
  checkOut: string;
  pointsPerNight: number; // average across the stay
  totalPoints: number;
  cashFees: number;
  source: string;
};
