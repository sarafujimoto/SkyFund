"use client";

import Link from "next/link";

// localStorage key: what was last launched, read by the capture page.
export const LAUNCH_KEY = "skyfund-launch";

export type LaunchLink = {
  program: string;
  url: string;
  prefilled: boolean; // the link opens the search already filled in
  origin: string;
  destination: string;
  date: string;
};

// Opens each program's award search. Remembers what was launched so the
// capture page can fill in the route and date for sites that don't put them in the URL.
export function SearchLauncher({ groups }: { groups: { title: string; links: LaunchLink[] }[] }) {
  const remember = (l: LaunchLink) => {
    try {
      localStorage.setItem(LAUNCH_KEY, JSON.stringify({ program: l.program, origin: l.origin, destination: l.destination, date: l.date }));
    } catch {}
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold text-slate-700">Check real availability</h2>
        <Link href="/capture" className="text-xs text-sky-700 underline">Set up the Save to SkyFund bookmark</Link>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Search a program&apos;s site, then click <span className="font-medium">Save to SkyFund</span> on the results page. Real results replace
        the mock data for that program, date and cabin.
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {groups.map((g) => (
          <div key={g.title}>
            <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">{g.title}</div>
            <div className="flex flex-wrap gap-1.5">
              {g.links.map((l) => (
                <a
                  key={l.program}
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => remember(l)}
                  className="rounded-full border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:border-sky-600 hover:text-sky-800"
                  title={l.prefilled ? "Opens with the search filled in" : "Opens the award search page; enter the route and date there"}
                >
                  {l.program}
                  {l.prefilled ? " ↗" : " ○"}
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-slate-400">↗ search filled in · ○ enter the route and date on the site</p>
    </section>
  );
}
