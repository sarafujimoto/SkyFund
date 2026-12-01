import type { Cabin } from "../types";

// Reads award results out of the visible text of an airline results page
// (document.body.innerText, captured by the bookmarklet). Text is sturdier
// than HTML structure, but still a best guess: every result goes through
// a review screen before it's saved. Tune per program once there are real
// page samples (they're stored in page_snapshots).

export type PageCapture = { url: string; title: string; text: string };

export type Candidate = {
  points: number;
  fees?: number;
  cabin?: Cabin;
  stops?: number;
  snippet: string; // the text it came from, shown in review
};

export type ParsedPage = {
  program?: string;
  origin?: string;
  destination?: string;
  date?: string;
  feeCurrency?: string; // set when fees look like they're not in USD
  candidates: Candidate[];
};

const PROGRAM_BY_HOST: [RegExp, string][] = [
  [/united\.com$/, "United MileagePlus"],
  [/aircanada\.com$/, "Air Canada Aeroplan"],
  [/britishairways\.com$/, "British Airways Club"],
  [/virginatlantic\.com$/, "Virgin Atlantic Flying Club"],
  [/(^|\.)aa\.com$/, "American AAdvantage"],
  [/(airfrance\.[a-z.]+|klm\.[a-z.]+|flyingblue\.com)$/, "Air France-KLM Flying Blue"],
  [/lifemiles\.com$/, "Avianca LifeMiles"],
  [/alaskaair\.com$/, "Alaska Atmos Rewards"],
];

// Route and date from the results URL, for sites that put them there.
function fromUrl(url: URL) {
  const p = url.searchParams;
  const origin = p.get("f") ?? p.get("org0") ?? p.get("origin") ?? undefined;
  const destination = p.get("t") ?? p.get("dest0") ?? p.get("destination") ?? undefined;
  const date = p.get("d") ?? p.get("departureDate0") ?? p.get("date") ?? undefined;
  return {
    origin: origin && /^[A-Z]{3}$/i.test(origin) ? origin.toUpperCase() : undefined,
    destination: destination && /^[A-Z]{3}$/i.test(destination) ? destination.toUpperCase() : undefined,
    date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
  };
}

const POINTS = /(\d{1,3}(?:,\d{3})+|\d{4,7}|\d{1,3}(?:\.\d{1,2})?\s?k)\s*(?:miles|points|pts|avios|mi)\b/i;
const NUMBER_ONLY = /^(\d{1,3}(?:,\d{3})+|\d{4,7}|\d{1,3}(?:\.\d{1,2})?\s?k)$/i;
const UNIT_ONLY = /^(miles|points|pts|avios)\b/i;
const FEES = /(US\s?\$|CA\s?\$|C\$|\$|£|€|USD|CAD|GBP|EUR)\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)|(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)\s?(USD|CAD|GBP|EUR)/;
const SKIP = /balance|you have|your miles|member|account|earn/i; // balance and earning lines, not prices

const CABINS: [Cabin, RegExp][] = [
  ["premium", /premium (economy|plus|select)|world traveller plus|premium cabin/i],
  ["first", /\bfirst\b|la premi[eè]re|flagship first/i],
  ["business", /business|polaris|upper class|club world|club suite|flagship business|signature/i],
  ["economy", /economy|main cabin|coach|world traveller\b/i],
];

function toNumber(s: string) {
  const clean = s.replace(/,/g, "").trim();
  return /k$/i.test(clean) ? Math.round(parseFloat(clean) * 1000) : Number(clean);
}

function cabinNear(lines: string[], i: number): Cabin | undefined {
  // Nearest line at or above the price (labels usually come first), then just below.
  for (const j of [i, i - 1, i - 2, i - 3, i - 4, i - 5, i - 6, i + 1]) {
    const line = lines[j];
    if (!line) continue;
    for (const [cabin, re] of CABINS) if (re.test(line)) return cabin;
  }
  return undefined;
}

// Nearest stops label at or above the price; text below usually belongs to the next flight.
function stopsAbove(lines: string[], i: number): number | undefined {
  for (let j = i; j >= Math.max(0, i - 5); j--) {
    if (/non-?stop|\bdirect\b/i.test(lines[j])) return 0;
    const m = lines[j].match(/(\d)\s*stops?\b/i);
    if (m) return Number(m[1]);
  }
  return undefined;
}

export function parsePage(page: PageCapture): ParsedPage {
  let url: URL | undefined;
  try {
    url = new URL(page.url);
  } catch {}
  const host = url?.hostname.replace(/^www\./, "") ?? "";
  const program = PROGRAM_BY_HOST.find(([re]) => re.test(host))?.[1];
  const route = url ? fromUrl(url) : {};

  const lines = page.text.split(/\n+/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const seen = new Set<string>();
  const candidates: Candidate[] = [];
  let feeCurrency: string | undefined;

  for (let i = 0; i < lines.length && candidates.length < 80; i++) {
    const line = lines[i];
    if (SKIP.test(line)) continue;

    // "52,500 miles" on one line, or "52,500" with "miles" on the next.
    let m = line.match(POINTS);
    let text = line;
    if (!m && NUMBER_ONLY.test(line) && UNIT_ONLY.test(lines[i + 1] ?? "")) {
      text = `${line} ${lines[i + 1]}`;
      m = text.match(POINTS);
    }
    if (!m) continue;
    const points = toNumber(m[1]);
    if (points < 1000 || points > 1_000_000) continue;

    // Fees: same line after the points, else the next couple of lines.
    const after = [text.slice((m.index ?? 0) + m[0].length), lines[i + 1], lines[i + 2]].filter(Boolean).join(" ");
    const f = after.match(FEES);
    const currency = f?.[1] ?? f?.[4];
    if (currency && !/^(US\s?\$|\$|USD)$/.test(currency)) feeCurrency = currency.replace(/\s/g, "");
    const fees = f ? toNumber(f[2] ?? f[3]) : undefined;

    const stops = stopsAbove(lines, i);

    const cabin = cabinNear(lines, i);
    const key = `${points}|${fees}|${cabin}|${stops}`;
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push({ points, fees, cabin, stops, snippet: lines.slice(Math.max(0, i - 1), i + 2).join(" · ").slice(0, 160) });
  }

  return { program, ...route, feeCurrency, candidates };
}
