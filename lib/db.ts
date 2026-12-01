import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";

// Local SQLite database at data/skyfund.db (git-ignored). Tables are created on first use.
// Set SKYFUND_DB to use a different file (tests use a throwaway one, never your real data).

const FILE = process.env.SKYFUND_DB ?? path.join(process.cwd(), "data", "skyfund.db");

let db: Database.Database | undefined;

export function getDb() {
  if (db) return db;
  mkdirSync(path.dirname(FILE), { recursive: true });
  db = new Database(FILE);
  db.pragma("journal_mode = WAL");
  db.exec(`
    -- Raw text of an airline results page, kept so parsers can be improved and re-run later.
    CREATE TABLE IF NOT EXISTS page_snapshots (
      id INTEGER PRIMARY KEY,
      url TEXT NOT NULL,
      title TEXT NOT NULL,
      text TEXT NOT NULL,
      captured_at TEXT NOT NULL
    );

    -- One reviewed result. status 'none' means "searched, no award space".
    -- Rows are never updated, so they also form a price history.
    CREATE TABLE IF NOT EXISTS captures (
      id INTEGER PRIMARY KEY,
      snapshot_id INTEGER REFERENCES page_snapshots(id),
      program TEXT NOT NULL,
      airline TEXT NOT NULL DEFAULT '',
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      date TEXT NOT NULL,
      cabin TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('available', 'none')),
      points INTEGER,
      taxes_fees REAL,
      stops INTEGER,
      captured_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS captures_route ON captures (origin, destination, date);

    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      saved_at TEXT NOT NULL,
      search_url TEXT NOT NULL,
      summary TEXT NOT NULL -- JSON snapshot
    );
  `);
  return db;
}
