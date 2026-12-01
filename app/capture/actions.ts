"use server";

import { AIRPORTS } from "@/config/airports";
import { FLIGHT_BOOKING } from "@/config/booking-links";
import type { PageCapture } from "@/lib/capture/parse";
import { saveCaptures, type NewCapture } from "@/lib/data/capture-store";
import { addDays, isValidDate } from "@/lib/dates";
import { CABIN_LABELS, type Cabin } from "@/lib/types";

// No auth: local, single-user for now. Add auth and rate limits before going public.

export type SavePayload = {
  page: PageCapture;
  program: string;
  origin: string;
  destination: string;
  date: string;
  rows: { cabin: Cabin; points: number; fees?: number; stops?: number }[];
  none: Cabin[]; // cabins searched with no award space
};

export type SaveResult = { ok: true; saved: number; searchUrl: string } | { ok: false; error: string };

export async function saveCapture(p: SavePayload): Promise<SaveResult> {
  if (!(p.program in FLIGHT_BOOKING)) return { ok: false, error: "Pick the program." };
  if (!AIRPORTS[p.origin] || !AIRPORTS[p.destination] || p.origin === p.destination)
    return { ok: false, error: "Pick the origin and destination." };
  if (!isValidDate(p.date)) return { ok: false, error: "Pick the flight date." };

  const isCabin = (c: string): c is Cabin => c in CABIN_LABELS;
  for (const r of p.rows) {
    if (!isCabin(r.cabin)) return { ok: false, error: "Every selected row needs a cabin." };
    if (!(r.points >= 1000 && r.points <= 1_000_000)) return { ok: false, error: `${r.points} points looks wrong.` };
    if (r.fees !== undefined && !(r.fees >= 0 && r.fees <= 5000)) return { ok: false, error: `$${r.fees} in fees looks wrong.` };
  }

  // Save every selected row (each is a separate flight), dropping exact duplicates.
  const seen = new Set<string>();
  const available = p.rows.filter((r) => {
    const key = `${r.cabin}|${r.points}|${r.fees}|${r.stops}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const cabinsFound = new Set(available.map((r) => r.cabin));

  const base = { program: p.program, airline: "", origin: p.origin, destination: p.destination, date: p.date };
  const rows: NewCapture[] = [
    ...available.map((r) => ({
      ...base,
      cabin: r.cabin,
      status: "available" as const,
      points: Math.round(r.points),
      taxes_fees: r.fees ?? null,
      stops: Number.isInteger(r.stops) ? r.stops! : null,
    })),
    ...p.none
      .filter((c) => isCabin(c) && !cabinsFound.has(c))
      .map((cabin) => ({ ...base, cabin, status: "none" as const, points: null, taxes_fees: null, stops: null })),
  ];
  if (rows.length === 0) return { ok: false, error: "Select at least one result, or mark a cabin as having no award space." };

  saveCaptures(
    { url: String(p.page.url).slice(0, 2000), title: String(p.page.title).slice(0, 300), text: String(p.page.text).slice(0, 300_000) },
    rows,
  );

  // Link back to a search that includes this date, in whichever direction it was.
  const outbound = p.origin === "SFO" || p.destination !== "SFO";
  const q = outbound
    ? { from: p.origin, to: p.destination, depart: p.date, return: addDays(p.date, 7) }
    : { from: p.destination, to: p.origin, depart: addDays(p.date, -7), return: p.date };
  return { ok: true, saved: rows.length, searchUrl: `/?${new URLSearchParams({ ...q, flex: "3" })}` };
}
