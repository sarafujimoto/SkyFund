import { AWARD_CHARTS } from "@/config/award-charts";
import { BASELINE_CPP, VERDICT_BAND } from "@/config/settings";
import { TRANSFER_PARTNERS, type CardCurrency, type TransferPartner } from "@/config/transfer-partners";
import type { AwardFlight } from "@/lib/types";

// ---------- Transfer partners ----------

export type TransferOption = TransferPartner & { cardPoints: number; baseline: number };

// Ways to pay `points` in `program` with the given cards, cheapest opportunity cost first.
// Banks transfer in 1,000-point increments, so card points round up.
export function transferOptions(program: string, points: number, cards: CardCurrency[]): TransferOption[] {
  return TRANSFER_PARTNERS.filter((t) => t.program === program && cards.includes(t.cardCurrency))
    .map((t) => ({
      ...t,
      cardPoints: Math.ceil(points / t.ratio / 1000) * 1000,
      baseline: BASELINE_CPP[t.cardCurrency],
    }))
    .sort((a, b) => a.cardPoints * a.baseline - b.cardPoints * b.baseline);
}

// ---------- Points-relative badges ----------

export type Badge = { label: string; tone: "good" | "neutral" | "warn" };

// Compare to the lowest price for the same cabin among `flights`
// (the same route and direction, within the searched date window).
export function relativeBadge(f: AwardFlight, flights: AwardFlight[]): Badge {
  const lowest = Math.min(...flights.filter((x) => x.cabin === f.cabin).map((x) => x.points));
  if (f.points <= lowest) return { label: "Lowest in your dates", tone: "good" };
  const pct = Math.round((f.points / lowest - 1) * 100);
  return { label: `+${pct}% vs. lowest`, tone: pct >= 40 ? "warn" : "neutral" };
}

export function saverPrice(f: AwardFlight): number | undefined {
  const entry = AWARD_CHARTS.find(
    (c) =>
      c.program === f.program &&
      (!c.airline || c.airline === f.airline) &&
      (c.route === `${f.origin}-${f.destination}` || c.route === `${f.destination}-${f.origin}`),
  );
  return entry?.saver[f.cabin];
}

// Only for fixed award chart programs.
export function saverBadge(f: AwardFlight): Badge | undefined {
  const saver = saverPrice(f);
  if (!saver) return undefined;
  if (f.points <= saver) return { label: "Saver price", tone: "good" };
  return { label: `+${Math.round((f.points / saver - 1) * 100)}% vs. saver`, tone: "warn" };
}

// ---------- Cash value verdict ----------

export type Verdict = "Use points" | "Borderline" | "Pay cash";

// CPP = (cash price − award taxes/fees) ÷ points × 100, using the points
// actually spent. Baseline is the points-weighted average of those currencies.
export function cashVerdict(costs: { points: number; baseline: number }[], fees: number, cashPrice: number) {
  const points = costs.reduce((sum, c) => sum + c.points, 0);
  const baseline = costs.reduce((sum, c) => sum + c.points * c.baseline, 0) / points;
  const cpp = ((cashPrice - fees) / points) * 100;
  const verdict: Verdict =
    cpp >= baseline * (1 + VERDICT_BAND) ? "Use points" : cpp >= baseline * (1 - VERDICT_BAND) ? "Borderline" : "Pay cash";
  return { cpp, baseline, verdict };
}
