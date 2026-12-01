import { AIRPORTS } from "@/config/airports";
import { DEFAULT_CARDS } from "@/config/settings";
import { ALL_CARDS, type CardCurrency } from "@/config/transfer-partners";
import { getDataSource } from "@/lib/data";
import { addDays, daysBetween, isValidDate, today } from "@/lib/dates";
import { cheapestPair, cheapestReturnAfter, searchRoundTrip, type RoundTripQuery } from "@/lib/round-trip";
import { CABIN_LABELS, type AwardFlight, type Cabin, type HotelAward } from "@/lib/types";
import { transferOptions } from "@/lib/value";

// Everything the page shows is derived from the URL's search params, so a
// trip can be shared, bookmarked, or rebuilt on the server to save it.

export type Params = Record<string, string | string[] | undefined>;

export type HotelChoice =
  | { kind: "award"; hotel: HotelAward }
  | { kind: "portal"; name: string; cash: number };

const str = (sp: Params, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
const positive = (s?: string) => (Number(s) > 0 ? Number(s) : undefined);

function parseQuery(sp: Params): RoundTripQuery {
  const from = str(sp, "from");
  const to = str(sp, "to");
  const depart = str(sp, "depart");
  const ret = str(sp, "return");
  const cabin = str(sp, "cabin");
  const departDate = isValidDate(depart) ? depart : addDays(today(), 45);
  return {
    origin: from && AIRPORTS[from] ? from : "SFO",
    destination: to && AIRPORTS[to] ? to : "NRT",
    departDate,
    returnDate: isValidDate(ret) ? ret : addDays(departDate, 10),
    flexDays: Math.min(7, Math.max(0, Number(str(sp, "flex") ?? 3) || 0)),
    cabin: cabin && cabin in CABIN_LABELS ? (cabin as Cabin) : undefined,
  };
}

// ?cards=chase,bilt (links) or repeated ?cards=chase&cards=bilt (form). Missing → defaults.
function parseCards(sp: Params): CardCurrency[] {
  if (sp.cards === undefined) return DEFAULT_CARDS;
  const values = ([] as string[]).concat(sp.cards).flatMap((v) => v.split(","));
  return ALL_CARDS.filter((c) => values.includes(c));
}

// Rough: long-haul flights from the US (over 8h) land the next calendar day.
function arrivalDate(f: AwardFlight) {
  return addDays(f.date, f.durationMin > 480 ? 1 : 0);
}

export async function resolveSearch(sp: Params) {
  const query = parseQuery(sp);
  const cards = parseCards(sp);

  let error: string | undefined;
  if (query.origin === query.destination) error = "Pick different origin and destination airports.";
  else if (query.returnDate < query.departDate) error = "Return date is before the departure date.";
  if (error) return { error, query, cards } as const;

  const source = getDataSource();
  const { outbound, inbound } = await searchRoundTrip(source, query);

  // Flights: selected via ?out=…&ret=…, defaulting to the cheapest valid pair,
  // preferring flights the selected cards can transfer to.
  const payable = (f: AwardFlight) => transferOptions(f.program, f.points, cards).length > 0;
  const payableIn = inbound.filter(payable);
  const best = cheapestPair(outbound.filter(payable), payableIn) ?? cheapestPair(outbound, inbound);
  const selectedOut = outbound.find((f) => f.id === sp.out) ?? best?.[0];
  const selectedRet =
    inbound.find((f) => f.id === sp.ret) ??
    (selectedOut
      ? (cheapestReturnAfter(payableIn, selectedOut.date) ?? cheapestReturnAfter(inbound, selectedOut.date))
      : undefined);

  // Hotel stay: arrival day to return day, unless overridden with ?checkin=…&checkout=….
  let checkIn = str(sp, "checkin");
  let checkOut = str(sp, "checkout");
  if (!isValidDate(checkIn) || !isValidDate(checkOut) || checkOut <= checkIn) {
    checkIn = selectedOut ? arrivalDate(selectedOut) : query.departDate;
    checkOut = selectedRet ? selectedRet.date : query.returnDate;
  }
  const nights = Math.max(0, daysBetween(checkIn, checkOut));
  const hotels = nights > 0 ? await source.searchHotels({ city: query.destination, checkIn, checkOut }) : [];

  // Hotel: ?hotel=<award hotel id>, or ?hotel=portal&hname=…&hcash=… for any hotel via a card portal.
  const hcash = positive(str(sp, "hcash"));
  const awardHotel = hotels.find((h) => h.id === sp.hotel);
  const hotel: HotelChoice | undefined = awardHotel
    ? { kind: "award", hotel: awardHotel }
    : sp.hotel === "portal" && hcash && nights > 0
      ? { kind: "portal", name: str(sp, "hname") || "Hotel", cash: hcash }
      : undefined;

  // Normalized params used to build links and hidden form fields.
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") params[k] = v;
  if (selectedOut) params.out = selectedOut.id;
  if (selectedRet) params.ret = selectedRet.id;
  params.cards = cards.join(",");

  return {
    query,
    cards,
    outbound,
    inbound,
    selectedOut,
    selectedRet,
    checkIn,
    checkOut,
    nights,
    hotels,
    hotel,
    flightCash: positive(params.cash),
    hotelCash: hcash,
    params,
  };
}

export type ResolvedSearch = Exclude<Awaited<ReturnType<typeof resolveSearch>>, { error: string }>;
