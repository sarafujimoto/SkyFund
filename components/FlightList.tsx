import Link from "next/link";
import { formatDate } from "@/lib/dates";
import { CABIN_LABELS, type AwardFlight } from "@/lib/types";
import { relativeBadge, saverBadge, transferOptions, type Badge } from "@/lib/value";
import { CARD_SHORT, type CardCurrency } from "@/config/transfer-partners";

export const fmtPoints = (n: number) => n.toLocaleString("en-US");
export const fmtUsd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const TONES: Record<Badge["tone"], string> = {
  good: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  neutral: "bg-slate-50 text-slate-600 ring-slate-200",
  warn: "bg-amber-50 text-amber-700 ring-amber-200",
};

export function BadgePill({ badge }: { badge: Badge }) {
  return <span className={`rounded-full px-2 py-0.5 ring-1 ${TONES[badge.tone]}`}>{badge.label}</span>;
}

function fmtDuration(min: number) {
  return `${Math.floor(min / 60)}h ${min % 60}m`;
}

function fmtStops(stops: number) {
  return stops < 0 ? "Stops unknown" : stops === 0 ? "Nonstop" : `${stops} stop`;
}

function fmtAge(iso: string) {
  const hours = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 3_600_000));
  return hours < 1 ? "just now" : hours < 48 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}

type Props = {
  title: string;
  flights: AwardFlight[];
  cards: CardCurrency[];
  selectedId?: string;
  hrefFor: (f: AwardFlight) => string;
  isDisabled?: (f: AwardFlight) => boolean; // e.g. a return that leaves before the outbound
};

export function FlightList({ title, flights, cards, selectedId, hrefFor, isDisabled }: Props) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-slate-700">
        {title} <span className="font-normal text-slate-400">· {flights.length} options</span>
      </h2>
      {flights.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
          No award space in this date window.
        </p>
      )}
      <ul className="space-y-2">
        {flights.map((f) => {
          const selected = f.id === selectedId;
          const disabled = isDisabled?.(f);
          const saver = saverBadge(f);
          const transfers = transferOptions(f.program, f.points, cards);
          return (
            <li key={f.id}>
              <Link
                href={hrefFor(f)}
                scroll={false}
                className={`block rounded-lg border bg-white px-3 py-2 hover:border-slate-400 ${
                  selected ? "border-sky-600 ring-2 ring-sky-600" : "border-slate-200"
                } ${disabled ? "opacity-40" : ""}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900">
                      {formatDate(f.date)} · {f.airline || f.program}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {[CABIN_LABELS[f.cabin], fmtStops(f.stops), f.durationMin > 0 && fmtDuration(f.durationMin), `via ${f.program}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold text-slate-900">{fmtPoints(f.points)}</div>
                    <div className="text-xs text-slate-500">+ {fmtUsd(f.taxesFees)}</div>
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                  {f.source === "capture" ? (
                    <BadgePill badge={{ label: `Real · seen ${fmtAge(f.fetchedAt)}`, tone: "good" }} />
                  ) : (
                    <span className="rounded-full px-1.5 py-0.5 text-slate-400 ring-1 ring-slate-200">mock</span>
                  )}
                  <BadgePill badge={relativeBadge(f, flights)} />
                  {saver && <BadgePill badge={saver} />}
                  <span className="text-slate-500">
                    {transfers.length
                      ? "From " + transfers.map((t) => `${CARD_SHORT[t.cardCurrency]}${t.ratio === 1 ? "" : ` 1:${t.ratio}`}`).join(" · ")
                      : "No transfer from your cards"}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
