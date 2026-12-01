import { getDb } from "@/lib/db";
import type { TripSummary } from "@/lib/trip";

// Saved trips, stored in SQLite (lib/db.ts).

export type SavedTrip = {
  id: string;
  name: string;
  savedAt: string;
  searchUrl: string; // reopens the trip in the search page
  summary: TripSummary; // snapshot at save time
};

export interface TripStore {
  list(): Promise<SavedTrip[]>;
  save(trip: SavedTrip): Promise<void>;
  remove(id: string): Promise<void>;
}

type Row = { id: string; name: string; saved_at: string; search_url: string; summary: string };

export const tripStore: TripStore = {
  async list() {
    const rows = getDb().prepare("SELECT * FROM trips ORDER BY saved_at DESC").all() as Row[];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      savedAt: r.saved_at,
      searchUrl: r.search_url,
      summary: JSON.parse(r.summary),
    }));
  },
  async save(t) {
    getDb()
      .prepare("INSERT INTO trips (id, name, saved_at, search_url, summary) VALUES (?, ?, ?, ?, ?)")
      .run(t.id, t.name, t.savedAt, t.searchUrl, JSON.stringify(t.summary));
  },
  async remove(id) {
    getDb().prepare("DELETE FROM trips WHERE id = ?").run(id);
  },
};
