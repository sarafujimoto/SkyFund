import { CAPTURE_MAX_AGE_DAYS } from "@/config/settings";
import { getDb } from "@/lib/db";
import type { PageCapture } from "@/lib/capture/parse";
import type { Cabin } from "@/lib/types";
import type { FlightQuery } from "./source";

export type CaptureRow = {
  id: number;
  program: string;
  airline: string;
  origin: string;
  destination: string;
  date: string;
  cabin: Cabin;
  status: "available" | "none";
  points: number | null;
  taxes_fees: number | null;
  stops: number | null;
  captured_at: string;
};

export type NewCapture = Omit<CaptureRow, "id" | "captured_at">;

// Saves a page snapshot and its reviewed results in one transaction.
export function saveCaptures(page: PageCapture, rows: NewCapture[]) {
  const db = getDb();
  const now = new Date().toISOString();
  const insertPage = db.prepare("INSERT INTO page_snapshots (url, title, text, captured_at) VALUES (?, ?, ?, ?)");
  const insertRow = db.prepare(`
    INSERT INTO captures (snapshot_id, program, airline, origin, destination, date, cabin, status, points, taxes_fees, stops, captured_at)
    VALUES (@snapshot_id, @program, @airline, @origin, @destination, @date, @cabin, @status, @points, @taxes_fees, @stops, @captured_at)`);
  db.transaction(() => {
    const snapshot_id = insertPage.run(page.url, page.title, page.text, now).lastInsertRowid;
    for (const r of rows) insertRow.run({ ...r, snapshot_id, captured_at: now });
  })();
}

// Results from the latest fresh capture for each program + date + cabin on a route
// (a capture can hold several flights, all saved at the same time).
export function latestCaptures(q: FlightQuery): CaptureRow[] {
  const since = new Date(Date.now() - CAPTURE_MAX_AGE_DAYS * 86_400_000).toISOString();
  return getDb()
    .prepare(
      `SELECT * FROM captures c
       WHERE origin = @origin AND destination = @destination
         AND date BETWEEN @startDate AND @endDate
         AND (@cabin IS NULL OR cabin = @cabin)
         AND captured_at >= @since
         AND captured_at = (SELECT MAX(captured_at) FROM captures x
                   WHERE x.program = c.program AND x.origin = c.origin AND x.destination = c.destination
                     AND x.date = c.date AND x.cabin = c.cabin)`,
    )
    .all({ ...q, cabin: q.cabin ?? null, since }) as CaptureRow[];
}

export function countCaptures() {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT snapshot_id) AS pages FROM captures")
    .get() as { n: number; pages: number };
  return row;
}
