import Link from "next/link";
import { Suspense } from "react";
import { FlightList } from "@/components/FlightList";
import { HotelPicker } from "@/components/HotelPicker";
import { SearchForm } from "@/components/SearchForm";
import { SearchLauncher, type LaunchLink } from "@/components/SearchLauncher";
import { FLIGHT_BOOKING } from "@/config/booking-links";
import { TripSummary } from "@/components/TripSummary";
import { resolveSearch, type Params } from "@/lib/resolve-search";
import { buildTrip } from "@/lib/trip";
import type { AwardFlight } from "@/lib/types";

export default function Page(props: PageProps<"/">) {
  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
      <header className="flex items-baseline justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Points Trip Planner</h1>
        <nav className="flex gap-4 text-sm">
          <Link href="/capture" className="text-sky-700 underline">Capture</Link>
          <Link href="/trips" className="text-sky-700 underline">Saved trips</Link>
        </nav>
      </header>
      <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
        <Search searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Search({ searchParams }: { searchParams: Promise<Params> }) {
  const r = await resolveSearch(await searchParams);

  if ("error" in r) {
    return (
      <>
        <SearchForm query={r.query} cards={r.cards} />
        <p className="text-sm text-red-700">{r.error}</p>
      </>
    );
  }

  const hrefWith = (key: "out" | "ret", f: AwardFlight) => {
    const next = new URLSearchParams(r.params);
    next.set(key, f.id);
    // New flights mean new stay dates, so drop any manual check-in/out.
    next.delete("checkin");
    next.delete("checkout");
    return `/?${next}`;
  };

  // Award-search links per direction, for the programs that showed up in results.
  const launchLinks = (flights: AwardFlight[], origin: string, destination: string, date: string): LaunchLink[] => {
    const programs = new Set(flights.map((f) => f.program));
    return Object.keys(FLIGHT_BOOKING)
      .filter((p) => programs.size === 0 || programs.has(p))
      .map((program) => {
        const url = FLIGHT_BOOKING[program](origin, destination, date);
        return { program, url, prefilled: url.includes(date), origin, destination, date };
      });
  };
  const { origin, destination } = r.query;
  const launcher = [
    { title: `Outbound ${origin} → ${destination}`, links: launchLinks(r.outbound, origin, destination, r.selectedOut?.date ?? r.query.departDate) },
    { title: `Return ${destination} → ${origin}`, links: launchLinks(r.inbound, destination, origin, r.selectedRet?.date ?? r.query.returnDate) },
  ];

  return (
    <>
      <SearchForm query={r.query} cards={r.cards} />
      <TripSummary summary={buildTrip(r)} params={r.params} hotelIsPortal={r.hotel?.kind === "portal"} />
      <div className="grid gap-6 md:grid-cols-2">
        <FlightList
          title={`Outbound ${r.query.origin} → ${r.query.destination}`}
          flights={r.outbound}
          cards={r.cards}
          selectedId={r.selectedOut?.id}
          hrefFor={(f) => hrefWith("out", f)}
        />
        <FlightList
          title={`Return ${r.query.destination} → ${r.query.origin}`}
          flights={r.inbound}
          cards={r.cards}
          selectedId={r.selectedRet?.id}
          hrefFor={(f) => hrefWith("ret", f)}
          isDisabled={(f) => !!r.selectedOut && f.date <= r.selectedOut.date}
        />
      </div>
      {r.selectedOut && r.selectedRet && <HotelPicker r={r} />}
      <SearchLauncher groups={launcher} />
    </>
  );
}
