import Form from "next/form";
import { saveTrip } from "@/app/actions";
import { CARD_NAMES, CARD_SHORT } from "@/config/transfer-partners";
import { formatDate } from "@/lib/dates";
import type { TripSummary as Summary } from "@/lib/trip";
import type { Verdict } from "@/lib/value";
import { fmtPoints, fmtUsd } from "./FlightList";
import { HiddenParams } from "./HiddenParams";

const VERDICT_STYLE: Record<Verdict, string> = {
  "Use points": "bg-emerald-600 text-white",
  Borderline: "bg-amber-400 text-amber-950",
  "Pay cash": "bg-red-600 text-white",
};

function VerdictLine({ label, v }: { label: string; v?: { verdict: Verdict; cpp: number; baseline: number } }) {
  if (!v) return null;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-14 text-slate-500">{label}</span>
      <span className={`rounded-full px-2.5 py-0.5 font-medium ${VERDICT_STYLE[v.verdict]}`}>{v.verdict}</span>
      <span className="text-slate-700">
        {v.cpp.toFixed(2)}¢ per point<span className="text-slate-500"> vs. {v.baseline.toFixed(2)}¢ baseline</span>
      </span>
    </div>
  );
}

type Props = { summary: Summary; params: Record<string, string>; hotelIsPortal: boolean };

export function TripSummary({ summary: s, params, hotelIsPortal }: Props) {
  if (!s.dates) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-500">
        Pick an outbound and a return flight to start a trip.
      </div>
    );
  }
  const input = "w-24 rounded-md border border-slate-300 px-2 py-1";

  return (
    <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
      {/* Totals */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-sm text-slate-600">
          {formatDate(s.dates.depart)} → {formatDate(s.dates.return)}
          {s.nights > 0 && <span className="text-slate-400"> · {s.nights} nights</span>}
        </div>
        <div className="text-right">
          <span className="text-2xl font-semibold text-slate-900">{fmtPoints(s.totals.points)}</span>
          <span className="ml-1 text-sm text-slate-500">points + {fmtUsd(s.totals.fees)}</span>
        </div>
      </div>
      <ul className="flex flex-wrap justify-end gap-2 text-xs">
        {s.totals.byCurrency.map((c) => (
          <li key={c.currency} className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
            {fmtPoints(c.points)} {c.currency}
          </li>
        ))}
      </ul>
      {s.dates.return <= s.dates.depart && (
        <p className="text-sm text-amber-700">This return leaves before or on the outbound date.</p>
      )}

      {/* Trip parts */}
      <ul className="divide-y divide-slate-100 text-sm">
        {s.parts.map((p) => (
          <li key={p.key} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <div className="font-medium text-slate-900">{p.title}</div>
              <div className="truncate text-xs text-slate-500">{p.subtitle}</div>
            </div>
            <div className="shrink-0 text-right">
              <div className="font-semibold text-slate-900">
                {p.portalCard ? "~" : ""}
                {fmtPoints(p.points)}
              </div>
              <div className="text-xs text-slate-500">+ {fmtUsd(p.fees)}</div>
            </div>
          </li>
        ))}
        {!s.parts.some((p) => p.key === "hotel") && (
          <li className="py-2 text-xs text-slate-500">No hotel yet. Pick one below.</li>
        )}
      </ul>

      {/* How the points get paid */}
      <div className="rounded-md bg-slate-50 p-3 text-sm">
        <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">Paying with your cards</div>
        <ul className="space-y-1">
          {s.payments.map((p, i) => (
            <li key={i}>
              {p.portalCard ? (
                <>
                  ~{fmtPoints(p.programPoints)} {CARD_NAMES[p.portalCard]} via portal{" "}
                  <span className="text-slate-500">({p.parts.join(" + ")})</span>
                </>
              ) : (
                <>
                  <span className="font-medium">{fmtPoints(p.programPoints)} {p.program}</span>{" "}
                  <span className="text-slate-500">({p.parts.join(" + ")})</span>
                  {p.transfer ? (
                    <span className="text-slate-700">
                      {" "}← {fmtPoints(p.transfer.cardPoints)} {CARD_NAMES[p.transfer.cardCurrency]}
                      {p.transfer.ratio !== 1 && ` (1:${p.transfer.ratio})`}
                      {p.transfer.notes && <span className="text-amber-700"> · {p.transfer.notes}</span>}
                      {p.alternatives.length > 0 && (
                        <span className="text-xs text-slate-500">
                          {" "}· also {p.alternatives.map((a) => CARD_SHORT[a.cardCurrency]).join(", ")}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-amber-700"> · none of your selected cards transfer here</span>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
        {s.portalNote && <p className="mt-1 text-xs text-slate-500">Portal estimate: {s.portalNote}</p>}
      </div>

      {/* Cash prices and verdicts */}
      <div className="space-y-2 border-t border-slate-100 pt-3">
        <Form action="/" className="flex flex-wrap items-center gap-2 text-sm">
          <HiddenParams params={params} omit={["cash", "hcash"]} />
          <label htmlFor="cash" className="text-slate-600">Cash price: flights $</label>
          <input id="cash" name="cash" type="number" min="1" step="1" defaultValue={s.flightCash} placeholder="1450" className={input} />
          {s.parts.some((p) => p.key === "hotel") && (
            <>
              <label htmlFor="hcash" className="text-slate-600">hotel $</label>
              <input id="hcash" name="hcash" type="number" min="1" step="1" defaultValue={s.hotelCash} placeholder="900" className={input} />
            </>
          )}
          <button type="submit" className="rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-50">
            Check value
          </button>
        </Form>
        <VerdictLine label="Flights" v={s.flightVerdict} />
        <VerdictLine label="Hotel" v={s.hotelVerdict} />
        {hotelIsPortal && <p className="text-xs text-slate-500">Portal hotels are paid at the portal&apos;s fixed value, so there&apos;s no verdict.</p>}
      </div>

      {/* How to book */}
      <details className="border-t border-slate-100 pt-3 text-sm">
        <summary className="cursor-pointer font-medium text-slate-800">How to book</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-700">
          {s.steps.flat().map((step, i) => (
            <li key={i}>
              {step.text}
              {step.href && step.href !== "#" && (
                <>
                  {" "}
                  <a href={step.href} target="_blank" rel="noreferrer" className="text-sky-700 underline">
                    Open ↗
                  </a>
                </>
              )}
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-slate-500">This app doesn&apos;t book or transfer anything. Prices here are from mock data.</p>
      </details>

      {/* Save */}
      <form action={saveTrip} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-sm">
        <input type="hidden" name="query" value={new URLSearchParams(params).toString()} />
        <input name="name" placeholder="Trip name (optional)" className="w-56 rounded-md border border-slate-300 px-2 py-1" />
        <button type="submit" className="rounded-md bg-slate-900 px-3 py-1 font-medium text-white hover:bg-slate-700">
          Save trip
        </button>
      </form>
    </div>
  );
}
