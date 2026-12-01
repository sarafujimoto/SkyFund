import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { deleteTrip } from "@/app/actions";
import { fmtPoints, fmtUsd } from "@/components/FlightList";
import { formatDate } from "@/lib/dates";
import { tripStore } from "@/lib/trips-store";

export default function TripsPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
      <header className="flex items-baseline justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Saved trips</h1>
        <Link href="/" className="text-sm text-sky-700 underline">New search</Link>
      </header>
      <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
        <TripList />
      </Suspense>
    </main>
  );
}

async function TripList() {
  await connection(); // read the file on every request, not at build time
  const trips = await tripStore.list();

  if (trips.length === 0) {
    return <p className="text-sm text-slate-500">No saved trips yet. Build one from a search and press Save trip.</p>;
  }

  return (
    <ul className="space-y-3">
      {trips.map((t) => {
        const s = t.summary;
        const verdicts = [s.flightVerdict && `Flights: ${s.flightVerdict.verdict}`, s.hotelVerdict && `Hotel: ${s.hotelVerdict.verdict}`].filter(Boolean);
        return (
          <li key={t.id} className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <Link href={t.searchUrl} className="font-medium text-slate-900 hover:underline">{t.name}</Link>
                <div className="text-sm text-slate-500">
                  {s.dates && `${formatDate(s.dates.depart)} → ${formatDate(s.dates.return)}`}
                  {s.nights > 0 && ` · ${s.nights} nights`}
                </div>
              </div>
              <div className="text-right">
                <span className="text-lg font-semibold text-slate-900">{fmtPoints(s.totals.points)}</span>
                <span className="ml-1 text-sm text-slate-500">points + {fmtUsd(s.totals.fees)}</span>
              </div>
            </div>
            <ul className="mt-2 space-y-0.5 text-sm text-slate-700">
              {s.parts.map((p) => (
                <li key={p.key}>
                  {p.title} <span className="text-slate-500">· {p.subtitle}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap gap-2">
                {s.totals.byCurrency.map((c) => (
                  <span key={c.currency} className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
                    {fmtPoints(c.points)} {c.currency}
                  </span>
                ))}
                {verdicts.map((v) => (
                  <span key={v as string} className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-800">{v}</span>
                ))}
              </div>
              <form action={deleteTrip}>
                <input type="hidden" name="id" value={t.id} />
                <button type="submit" className="text-slate-500 underline hover:text-red-700">Delete</button>
              </form>
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              Saved {new Date(t.savedAt).toLocaleString("en-US")} · prices as of saving
            </div>
          </li>
        );
      })}
    </ul>
  );
}
