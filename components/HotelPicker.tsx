import Form from "next/form";
import Link from "next/link";
import { CITY_NAMES } from "@/config/airports";
import { PORTALS } from "@/config/portals";
import { CARD_SHORT } from "@/config/transfer-partners";
import { formatDate } from "@/lib/dates";
import type { ResolvedSearch } from "@/lib/resolve-search";
import { portalOptions } from "@/lib/trip";
import { transferOptions } from "@/lib/value";
import { fmtPoints, fmtUsd } from "./FlightList";
import { HiddenParams } from "./HiddenParams";

const input = "rounded-md border border-slate-300 bg-white px-2 py-1 text-sm";

export function HotelPicker({ r }: { r: ResolvedSearch }) {
  const city = CITY_NAMES[r.query.destination] ?? r.query.destination;
  const href = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(r.params);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    return `/?${next}`;
  };
  const portal = r.hotel?.kind === "portal" ? r.hotel : undefined;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-sm font-semibold text-slate-700">
          Hotel in {city}{" "}
          <span className="font-normal text-slate-400">
            · {r.nights > 0 ? `${formatDate(r.checkIn)} → ${formatDate(r.checkOut)}, ${r.nights} nights` : "pick valid dates"}
          </span>
        </h2>
        <Form action="/" className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <HiddenParams params={r.params} omit={["checkin", "checkout"]} />
          <label htmlFor="checkin">Check in</label>
          <input id="checkin" name="checkin" type="date" defaultValue={r.checkIn} className={input} />
          <label htmlFor="checkout">Check out</label>
          <input id="checkout" name="checkout" type="date" defaultValue={r.checkOut} className={input} />
          <button type="submit" className="rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-50">
            Change dates
          </button>
        </Form>
      </div>

      <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
        {/* Award hotels (transfer points to the hotel program) */}
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
            Award stays · transfer to the hotel program
          </h3>
          {r.hotels.length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
              No award rooms for every night of these dates.
            </p>
          )}
          <ul className="space-y-2">
            {r.hotels.map((h) => {
              const selected = r.hotel?.kind === "award" && r.hotel.hotel.id === h.id;
              const transfers = transferOptions(h.program, h.totalPoints, r.cards);
              return (
                <li key={h.id}>
                  <Link
                    href={href({ hotel: h.id, hname: null, hcash: null })}
                    scroll={false}
                    className={`block rounded-lg border bg-white px-3 py-2 hover:border-slate-400 ${
                      selected ? "border-sky-600 ring-2 ring-sky-600" : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-slate-900">{h.hotelName}</div>
                        <div className="text-xs text-slate-500">
                          {h.program} · {fmtPoints(h.pointsPerNight)}/night
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-sm font-semibold text-slate-900">{fmtPoints(h.totalPoints)}</div>
                        <div className="text-xs text-slate-500">+ {fmtUsd(h.cashFees)}</div>
                      </div>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">
                      {transfers.length
                        ? "From " + transfers.map((t) => `${CARD_SHORT[t.cardCurrency]}${t.ratio === 1 ? "" : ` 1:${t.ratio}`}`).join(" · ")
                        : "No transfer from your cards"}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          {r.hotel && (
            <Link href={href({ hotel: null, hname: null, hcash: null })} scroll={false} className="mt-2 inline-block text-xs text-slate-500 underline">
              Remove hotel
            </Link>
          )}
        </div>

        {/* Any hotel via a card travel portal */}
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Any hotel · card travel portal</h3>
          <Form
            action="/"
            className={`space-y-2 rounded-lg border bg-white p-3 text-sm ${portal ? "border-sky-600 ring-2 ring-sky-600" : "border-slate-200"}`}
          >
            <HiddenParams params={r.params} omit={["hotel", "hname", "hcash"]} />
            <input type="hidden" name="hotel" value="portal" />
            <p className="text-xs text-slate-500">
              Enter a hotel&apos;s total cash price for these dates (from Google Hotels or the hotel&apos;s site) to estimate the points.
            </p>
            <input name="hname" placeholder="Hotel name" defaultValue={portal?.name} className={`${input} w-full`} />
            <div className="flex items-center gap-2">
              <span className="text-slate-400">$</span>
              <input name="hcash" type="number" min="1" step="1" required placeholder="Total incl. taxes" defaultValue={portal?.cash} className={`${input} w-full`} />
            </div>
            <button type="submit" className="w-full rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-50">
              Estimate with portal
            </button>
            {portal && (
              <ul className="space-y-0.5 border-t border-slate-100 pt-2 text-xs text-slate-700">
                {portalOptions(portal.cash, r.cards).map((o) => (
                  <li key={o.card} className="flex justify-between">
                    <span>{PORTALS[o.card].name} <span className="text-slate-400">({o.cpp}¢)</span></span>
                    <span className="font-medium">~{fmtPoints(o.points)} {CARD_SHORT[o.card]}</span>
                  </li>
                ))}
                {r.cards.length === 0 && <li className="text-amber-700">Select a card above to see portal points.</li>}
              </ul>
            )}
            {portal && r.cards.length > 0 && (
              <p className="text-[11px] text-slate-500">Estimate only. Check the exact points in your portal.</p>
            )}
          </Form>
        </div>
      </div>
    </section>
  );
}
