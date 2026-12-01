import type { CardCurrency } from "./transfer-partners";

// App settings. Edit freely.

// Cards pre-selected when the URL doesn't say which cards to use.
// Anyone can change their cards in the search form (saved as ?cards=…).
export const DEFAULT_CARDS: CardCurrency[] = ["chase", "bilt"];

// Baseline value in cents per point. A redemption is judged against the
// baseline of the currency that pays for it.
export const BASELINE_CPP: Record<string, number> = {
  // Card currencies
  chase: 1.7,
  amex: 1.7,
  capitalone: 1.6,
  citi: 1.6,
  bilt: 1.8,
  wellsfargo: 1.5,
  // Program currencies (used when none of the selected cards transfer to the program)
  "United MileagePlus": 1.2,
  "American AAdvantage": 1.4,
  "Alaska Atmos Rewards": 1.4,
  "Air Canada Aeroplan": 1.4,
  "British Airways Club": 1.4,
  "Virgin Atlantic Flying Club": 1.4,
  "Air France-KLM Flying Blue": 1.3,
  "Avianca LifeMiles": 1.5,
  "World of Hyatt": 1.7,
  "Hilton Honors": 0.5,
  "Marriott Bonvoy": 0.8,
  "IHG One Rewards": 0.6,
};

// Captured results older than this are ignored (award space changes fast).
export const CAPTURE_MAX_AGE_DAYS = 14;

// Verdict thresholds relative to baseline: ≥ 1.2× → Use points, ≥ 0.8× → Borderline, else Pay cash.
export const VERDICT_BAND = 0.2;
