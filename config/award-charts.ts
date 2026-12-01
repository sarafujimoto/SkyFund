import type { Cabin } from "@/lib/types";

// Saver prices (one-way, points) for fixed award chart programs.
// Route is matched in either direction. `airline` narrows the entry to one
// operating carrier (e.g. Virgin Atlantic's chart for ANA flights; its own
// flights are dynamically priced). Approximate: check program sites.

export type ChartEntry = {
  program: string;
  airline?: string;
  route: string; // "SFO-NRT"
  saver: Partial<Record<Cabin, number>>;
};

export const AWARD_CHARTS: ChartEntry[] = [
  { program: "United MileagePlus", airline: "ANA", route: "SFO-NRT", saver: { economy: 35000, business: 88000 } },
  { program: "Air Canada Aeroplan", route: "SFO-NRT", saver: { economy: 45000, business: 75000, first: 105000 } },
  { program: "Air Canada Aeroplan", route: "SFO-LHR", saver: { economy: 35000, business: 70000 } },
  { program: "Virgin Atlantic Flying Club", airline: "ANA", route: "SFO-NRT", saver: { business: 52500, first: 72500 } },
  { program: "Avianca LifeMiles", route: "SFO-NRT", saver: { economy: 39000, business: 75000 } },
  { program: "British Airways Club", route: "SFO-LHR", saver: { economy: 22000, premium: 41500, business: 68000, first: 90000 } },
  { program: "British Airways Club", route: "SFO-HNL", saver: { economy: 16500, business: 31000 } },
  { program: "American AAdvantage", route: "SFO-LHR", saver: { economy: 30000, business: 57500 } },
];
