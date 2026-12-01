// Card currency → loyalty program transfer partners.
//
// Partners and ratios change. This list is from memory as of late 2026 and
// MUST be checked against each bank's current partner page before transferring.
// Entries marked "verify" are the ones I'm least sure of.
//
// ratio = program points received per 1 card point (Amex → Hilton is 1:2, so 2).

export type CardCurrency = "chase" | "amex" | "capitalone" | "citi" | "bilt" | "wellsfargo";

export const CARD_NAMES: Record<CardCurrency, string> = {
  chase: "Chase Ultimate Rewards",
  amex: "Amex Membership Rewards",
  capitalone: "Capital One Miles",
  citi: "Citi ThankYou Points",
  bilt: "Bilt Rewards",
  wellsfargo: "Wells Fargo Rewards",
};

export const ALL_CARDS = Object.keys(CARD_NAMES) as CardCurrency[];

export const CARD_SHORT: Record<CardCurrency, string> = {
  chase: "Chase",
  amex: "Amex",
  capitalone: "Capital One",
  citi: "Citi",
  bilt: "Bilt",
  wellsfargo: "Wells Fargo",
};

export type TransferPartner = {
  cardCurrency: CardCurrency;
  program: string; // must match AwardFlight.program / HotelAward.program
  ratio: number;
  transferTime: string;
  notes?: string;
};

const p = (cardCurrency: CardCurrency, program: string, ratio = 1, transferTime = "Instant", notes?: string): TransferPartner =>
  ({ cardCurrency, program, ratio, transferTime, notes });

export const TRANSFER_PARTNERS: TransferPartner[] = [
  p("chase", "United MileagePlus"),
  p("chase", "Air Canada Aeroplan"),
  p("chase", "British Airways Club"),
  p("chase", "Air France-KLM Flying Blue"),
  p("chase", "Virgin Atlantic Flying Club"),
  p("chase", "World of Hyatt"),
  p("chase", "Marriott Bonvoy", 1, "1–2 days"),
  p("chase", "IHG One Rewards"),

  p("amex", "Air Canada Aeroplan"),
  p("amex", "British Airways Club"),
  p("amex", "Air France-KLM Flying Blue"),
  p("amex", "Virgin Atlantic Flying Club"),
  p("amex", "Avianca LifeMiles", 1, "Instant–1 day"),
  p("amex", "Hilton Honors", 2),
  p("amex", "Marriott Bonvoy", 1, "1–2 days"),

  p("capitalone", "Air Canada Aeroplan"),
  p("capitalone", "British Airways Club"),
  p("capitalone", "Air France-KLM Flying Blue"),
  p("capitalone", "Virgin Atlantic Flying Club"),
  p("capitalone", "Avianca LifeMiles", 1, "Instant–1 day"),

  p("citi", "American AAdvantage"),
  p("citi", "Air France-KLM Flying Blue"),
  p("citi", "Virgin Atlantic Flying Club"),
  p("citi", "Avianca LifeMiles", 1, "Instant–1 day"),

  p("bilt", "United MileagePlus"),
  p("bilt", "Air Canada Aeroplan"),
  p("bilt", "British Airways Club"),
  p("bilt", "Air France-KLM Flying Blue"),
  p("bilt", "Virgin Atlantic Flying Club"),
  p("bilt", "Alaska Atmos Rewards", 1, "Instant", "verify"),
  p("bilt", "World of Hyatt"),
  p("bilt", "Marriott Bonvoy", 1, "1–2 days"),
  p("bilt", "IHG One Rewards"),
  p("bilt", "Hilton Honors", 1, "Instant", "verify"),

  p("wellsfargo", "British Airways Club", 1, "Instant", "verify"),
  p("wellsfargo", "Air France-KLM Flying Blue", 1, "Instant", "verify"),
  p("wellsfargo", "Virgin Atlantic Flying Club", 1, "Instant", "verify"),
  p("wellsfargo", "Avianca LifeMiles", 1, "Instant–1 day", "verify"),
];
