import { FLIGHT_BOOKING, HOTEL_BOOKING, TRANSFER_URLS } from "@/config/booking-links";
import { PORTALS } from "@/config/portals";
import { BASELINE_CPP } from "@/config/settings";
import { CARD_NAMES, type CardCurrency } from "@/config/transfer-partners";
import { formatDate } from "@/lib/dates";
import type { ResolvedSearch } from "@/lib/resolve-search";
import { CABIN_LABELS, type AwardFlight } from "@/lib/types";
import { cashVerdict, transferOptions, type TransferOption } from "@/lib/value";

// A trip summary is plain data, so it can be saved as a snapshot.

export type TripPart = {
  key: "outbound" | "return" | "hotel";
  title: string;
  subtitle: string;
  program?: string; // award program; absent for a portal booking
  points: number; // program points, or card points for a portal booking
  fees: number; // cash taxes and fees
  bookUrl: string;
  portalCard?: CardCurrency;
};

// How one program's points get paid for. Points for the same program are
// added up first, since you'd make one transfer for the whole trip.
export type Payment = {
  program?: string;
  parts: string[]; // part titles
  programPoints: number;
  transfer?: TransferOption; // best transfer from the selected cards
  alternatives: TransferOption[];
  portalCard?: CardCurrency;
};

export type Step = { text: string; href?: string };

const n = (x: number) => x.toLocaleString("en-US");

function flightPart(key: "outbound" | "return", f: AwardFlight): TripPart {
  return {
    key,
    title: `${key === "outbound" ? "Outbound" : "Return"} ${f.origin} → ${f.destination}`,
    subtitle: `${formatDate(f.date)} · ${f.airline} ${CABIN_LABELS[f.cabin]} via ${f.program}`,
    program: f.program,
    points: f.points,
    fees: f.taxesFees,
    bookUrl: FLIGHT_BOOKING[f.program]?.(f.origin, f.destination, f.date) ?? "#",
  };
}

// Cheapest selected card for a portal booking, by opportunity cost.
export function portalOptions(cash: number, cards: CardCurrency[]) {
  return cards
    .map((card) => ({ card, points: Math.ceil((cash * 100) / PORTALS[card].cpp), cpp: PORTALS[card].cpp }))
    .sort((a, b) => a.points * BASELINE_CPP[a.card] - b.points * BASELINE_CPP[b.card]);
}

function payments(parts: TripPart[], cards: CardCurrency[]): Payment[] {
  const result: Payment[] = [];
  for (const part of parts) {
    if (part.portalCard) {
      result.push({ parts: [part.title], programPoints: part.points, alternatives: [], portalCard: part.portalCard });
      continue;
    }
    const existing = result.find((p) => p.program === part.program);
    if (existing) {
      existing.parts.push(part.title);
      existing.programPoints += part.points;
    } else {
      result.push({ program: part.program, parts: [part.title], programPoints: part.points, alternatives: [] });
    }
  }
  for (const p of result) {
    if (!p.program) continue;
    [p.transfer, ...p.alternatives] = transferOptions(p.program, p.programPoints, cards);
  }
  return result;
}

// What each payment costs in the currency actually spent, for totals and verdicts.
function spent(p: Payment) {
  if (p.portalCard) return { currency: CARD_NAMES[p.portalCard], points: p.programPoints, baseline: BASELINE_CPP[p.portalCard] };
  if (p.transfer) return { currency: CARD_NAMES[p.transfer.cardCurrency], points: p.transfer.cardPoints, baseline: p.transfer.baseline };
  return { currency: p.program!, points: p.programPoints, baseline: BASELINE_CPP[p.program!] ?? 1 };
}

export function buildTrip(r: ResolvedSearch) {
  const flights: TripPart[] = [];
  if (r.selectedOut) flights.push(flightPart("outbound", r.selectedOut));
  if (r.selectedRet) flights.push(flightPart("return", r.selectedRet));

  let hotel: TripPart | undefined;
  let portalNote: string | undefined;
  if (r.hotel?.kind === "award") {
    const h = r.hotel.hotel;
    hotel = {
      key: "hotel",
      title: h.hotelName,
      subtitle: `${formatDate(h.checkIn)} → ${formatDate(h.checkOut)} · ${r.nights} nights · ${n(h.pointsPerNight)}/night with ${h.program}`,
      program: h.program,
      points: h.totalPoints,
      fees: h.cashFees,
      bookUrl: HOTEL_BOOKING[h.program] ?? "#",
    };
  } else if (r.hotel?.kind === "portal") {
    const best = portalOptions(r.hotel.cash, r.cards)[0];
    if (best) {
      const portal = PORTALS[best.card];
      hotel = {
        key: "hotel",
        title: r.hotel.name,
        subtitle: `${formatDate(r.checkIn)} → ${formatDate(r.checkOut)} · ${r.nights} nights · $${n(r.hotel.cash)} via ${portal.name} at ~${best.cpp}¢/point`,
        points: best.points,
        fees: 0,
        bookUrl: portal.url,
        portalCard: best.card,
      };
      portalNote = portal.notes;
    }
  }

  const parts = hotel ? [...flights, hotel] : flights;
  const allPayments = payments(parts, r.cards);

  // Totals by the currency actually spent (card points, or program miles when no card transfers).
  const byCurrency = new Map<string, number>();
  for (const p of allPayments) {
    const s = spent(p);
    byCurrency.set(s.currency, (byCurrency.get(s.currency) ?? 0) + s.points);
  }

  const fees = (ps: TripPart[]) => ps.reduce((sum, p) => sum + p.fees, 0);
  const flightVerdict =
    r.flightCash && flights.length
      ? cashVerdict(payments(flights, r.cards).map(spent), fees(flights), r.flightCash)
      : undefined;
  const hotelVerdict =
    r.hotel?.kind === "award" && r.hotelCash && hotel
      ? cashVerdict(payments([hotel], r.cards).map(spent), hotel.fees, r.hotelCash)
      : undefined;

  return {
    dates: r.selectedOut && r.selectedRet ? { depart: r.selectedOut.date, return: r.selectedRet.date } : undefined,
    nights: r.nights,
    parts,
    payments: allPayments,
    totals: {
      points: [...byCurrency.values()].reduce((a, b) => a + b, 0),
      byCurrency: [...byCurrency].map(([currency, points]) => ({ currency, points })),
      fees: fees(parts),
    },
    flightCash: r.flightCash,
    hotelCash: r.hotelCash,
    flightVerdict,
    hotelVerdict,
    portalNote,
    steps: howToBook(allPayments, parts),
  };
}

export type TripSummary = ReturnType<typeof buildTrip>;

function howToBook(payments: Payment[], parts: TripPart[]): Step[][] {
  return payments.map((p) => {
    const what = p.parts.join(" + ");
    const url = parts.find((part) => part.title === p.parts[0])?.bookUrl;

    if (p.portalCard) {
      const portal = PORTALS[p.portalCard];
      return [
        { text: `Search for ${what} on ${portal.name} for the same dates.`, href: portal.url },
        { text: `Pay with about ${n(p.programPoints)} ${CARD_NAMES[p.portalCard]} points (~${portal.cpp}¢ each). Use the exact points price the portal shows.` },
      ];
    }

    const steps: Step[] = [
      { text: `Check that ${what} is still bookable with ${p.program} before moving any points. Transfers usually can't be undone.`, href: url },
    ];
    if (p.transfer) {
      const t = p.transfer;
      steps.push({
        text: `Transfer ${n(t.cardPoints)} ${CARD_NAMES[t.cardCurrency]} points → ${n(t.cardPoints * t.ratio)} ${p.program} points (1:${t.ratio}, ${t.transferTime}).`,
        href: TRANSFER_URLS[t.cardCurrency],
      });
    } else {
      steps.push({ text: `None of your selected cards transfer to ${p.program}. You'd need ${n(p.programPoints)} ${p.program} points already.` });
    }
    steps.push({ text: `Book ${what} on ${p.program} for ${n(p.programPoints)} points.`, href: url });
    return steps;
  });
}
