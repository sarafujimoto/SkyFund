// Generates seeded mock award data for Phase 1.
// Usage: npm run mock:generate [-- YYYY-MM-DD]   (start date defaults to today)
// Output: data/mock/flights.json, data/mock/hotels.json
//
// Prices are rough approximations of real award pricing (late 2026) and are
// only meant to make the UI realistic. Do not treat them as real availability.

import { mkdirSync, writeFileSync } from "node:fs";

const DAYS = 365;
const startDate = process.argv[2] ?? new Date().toISOString().slice(0, 10);

// Seeded PRNG (mulberry32) so the output is the same for a given start date.
let seed = 109;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function addDays(date, n) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function round(n, step) {
  return Math.round(n / step) * step;
}

// Peak travel periods by destination. Returns true if `date` is peak.
function isPeak(date, dest) {
  const md = date.slice(5); // "MM-DD"
  const between = (a, b) => md >= a && md <= b;
  if (md >= "12-18" || md <= "01-04") return true; // winter holidays
  if (between("06-15", "08-31")) return true; // summer
  if (between("11-20", "11-30")) return true; // Thanksgiving
  if (dest === "NRT" && (between("03-20", "04-10") || between("04-27", "05-06"))) return true; // sakura, Golden Week
  if (dest === "HNL" && between("03-10", "03-31")) return true; // spring break
  return false;
}

// Price rules:
//   fixed:   saver chart price; peak dates use `peak` if given. Availability drops at peak.
//   dynamic: price between min and max, pushed up on peak dates and weekends.
// fees: [outbound USD, return USD]. Outbound = from SFO; return = to SFO.
const ROUTES = {
  NRT: {
    duration: [665, 580], // SFO→NRT is longer (headwinds)
    options: [
      {
        program: "United MileagePlus", airline: "United", stops: 0,
        cabins: {
          economy: { type: "dynamic", min: 35000, max: 88000, step: 100, fees: [5.6, 42] },
          premium: { type: "dynamic", min: 55000, max: 120000, step: 100, fees: [5.6, 42] },
          business: { type: "dynamic", min: 88000, max: 220000, step: 100, fees: [5.6, 42], avail: 0.8 },
        },
      },
      {
        program: "United MileagePlus", airline: "ANA", stops: 0,
        cabins: {
          economy: { type: "fixed", points: 35000, fees: [5.6, 48], avail: 0.55 },
          business: { type: "fixed", points: 88000, fees: [5.6, 48], avail: 0.25 },
        },
      },
      {
        program: "Air Canada Aeroplan", airline: "ANA", stops: 0,
        cabins: {
          economy: { type: "fixed", points: 45000, fees: [40, 75], avail: 0.55 },
          business: { type: "fixed", points: 75000, fees: [40, 75], avail: 0.25 },
          first: { type: "fixed", points: 105000, fees: [40, 75], avail: 0.06 },
        },
      },
      {
        program: "Air Canada Aeroplan", airline: "Air Canada", stops: 1, extraMin: 190,
        cabins: {
          economy: { type: "fixed", points: 45000, peak: 55000, fees: [60, 95], avail: 0.7 },
          business: { type: "fixed", points: 75000, peak: 87500, fees: [60, 95], avail: 0.45 },
        },
      },
      {
        program: "Virgin Atlantic Flying Club", airline: "ANA", stops: 0,
        cabins: {
          business: { type: "fixed", points: 52500, fees: [190, 160], avail: 0.2 },
          first: { type: "fixed", points: 72500, fees: [210, 180], avail: 0.05 },
        },
      },
      {
        program: "Avianca LifeMiles", airline: "United", stops: 0,
        cabins: {
          economy: { type: "fixed", points: 39000, fees: [25, 60], avail: 0.4 },
          business: { type: "fixed", points: 75000, fees: [25, 60], avail: 0.2 },
        },
      },
    ],
  },
  LHR: {
    duration: [625, 665],
    options: [
      {
        program: "British Airways Club", airline: "British Airways", stops: 0,
        cabins: {
          economy: { type: "fixed", points: 22000, peak: 26000, fees: [245, 430], avail: 0.75 },
          premium: { type: "fixed", points: 41500, peak: 51500, fees: [420, 640], avail: 0.5 },
          business: { type: "fixed", points: 68000, peak: 85000, fees: [705, 1050], avail: 0.4 },
          first: { type: "fixed", points: 90000, peak: 112500, fees: [860, 1240], avail: 0.15 },
        },
      },
      {
        program: "Virgin Atlantic Flying Club", airline: "Virgin Atlantic", stops: 0,
        cabins: {
          economy: { type: "dynamic", min: 15000, max: 35000, step: 500, fees: [160, 350] },
          premium: { type: "dynamic", min: 27500, max: 60000, step: 500, fees: [290, 520] },
          business: { type: "dynamic", min: 47500, max: 120000, step: 500, fees: [450, 850], avail: 0.85 },
        },
      },
      {
        program: "United MileagePlus", airline: "United", stops: 0,
        cabins: {
          economy: { type: "dynamic", min: 30000, max: 80000, step: 100, fees: [5.6, 205] },
          premium: { type: "dynamic", min: 50000, max: 110000, step: 100, fees: [5.6, 280] },
          business: { type: "dynamic", min: 60000, max: 200000, step: 100, fees: [5.6, 355], avail: 0.85 },
        },
      },
      {
        program: "Air Canada Aeroplan", airline: "United", stops: 0,
        cabins: {
          economy: { type: "fixed", points: 35000, fees: [40, 245], avail: 0.5 },
          business: { type: "fixed", points: 70000, fees: [40, 395], avail: 0.2 },
        },
      },
      {
        program: "American AAdvantage", airline: "British Airways", stops: 0,
        cabins: {
          economy: { type: "fixed", points: 30000, fees: [230, 410], avail: 0.4 },
          business: { type: "fixed", points: 57500, fees: [690, 1020], avail: 0.2 },
        },
      },
      {
        program: "American AAdvantage", airline: "American", stops: 1, extraMin: 210,
        cabins: {
          economy: { type: "fixed", points: 30000, fees: [5.6, 210], avail: 0.6 },
          business: { type: "fixed", points: 57500, fees: [5.6, 360], avail: 0.3 },
        },
      },
      {
        program: "Air France-KLM Flying Blue", airline: "Air France", stops: 1, extraMin: 180,
        cabins: {
          economy: { type: "dynamic", min: 25000, max: 50000, step: 500, fees: [150, 260] },
          premium: { type: "dynamic", min: 40000, max: 75000, step: 500, fees: [180, 300], avail: 0.7 },
          business: { type: "dynamic", min: 60000, max: 150000, step: 500, fees: [200, 410], avail: 0.8 },
        },
      },
    ],
  },
  HNL: {
    duration: [340, 310],
    options: [
      {
        program: "United MileagePlus", airline: "United", stops: 0,
        cabins: {
          economy: { type: "dynamic", min: 15000, max: 40000, step: 100, fees: [5.6, 5.6] },
          business: { type: "dynamic", min: 35000, max: 90000, step: 100, fees: [5.6, 5.6], avail: 0.85 },
        },
      },
      {
        program: "Alaska Atmos Rewards", airline: "Hawaiian", stops: 0,
        cabins: {
          economy: { type: "dynamic", min: 12500, max: 35000, step: 500, fees: [5.6, 5.6] },
          business: { type: "dynamic", min: 40000, max: 90000, step: 500, fees: [5.6, 5.6], avail: 0.7 },
        },
      },
      {
        program: "American AAdvantage", airline: "American", stops: 0,
        cabins: {
          economy: { type: "dynamic", min: 12500, max: 35000, step: 500, fees: [5.6, 5.6] },
          business: { type: "dynamic", min: 32500, max: 80000, step: 500, fees: [5.6, 5.6], avail: 0.6 },
        },
      },
      {
        program: "British Airways Club", airline: "Alaska", stops: 0,
        cabins: {
          economy: { type: "fixed", points: 16500, fees: [5.6, 5.6], avail: 0.5 },
          business: { type: "fixed", points: 31000, fees: [5.6, 5.6], avail: 0.2 },
        },
      },
    ],
  },
};

function price(c, peak, weekend) {
  if (c.type === "fixed") {
    const avail = (c.avail ?? 0.5) * (peak ? 0.45 : 1);
    if (rand() > avail) return null;
    return peak && c.peak ? c.peak : c.points;
  }
  if (rand() > (c.avail ?? 0.95)) return null;
  // Skewed toward the low end; peak and weekend dates push it up.
  let x = rand() ** 2;
  if (peak) x = Math.min(1, x + 0.35 + rand() * 0.25);
  if (weekend) x = Math.min(1, x + 0.1);
  return round(c.min + (c.max - c.min) * x, c.step);
}

const flights = [];
for (const [dest, route] of Object.entries(ROUTES)) {
  for (const [dir, origin, destination] of [[0, "SFO", dest], [1, dest, "SFO"]]) {
    for (let i = 0; i < DAYS; i++) {
      const date = addDays(startDate, i);
      const day = new Date(date + "T00:00:00Z").getUTCDay();
      const peak = isPeak(date, dest);
      const weekend = day === 5 || day === 0;
      for (const opt of route.options) {
        for (const [cabin, c] of Object.entries(opt.cabins)) {
          const points = price(c, peak, weekend);
          if (points === null) continue;
          flights.push({
            id: `${opt.program.split(" ")[0]}-${opt.airline}-${origin}${destination}-${date}-${cabin}-${opt.stops}`
              .replace(/[^A-Za-z0-9-]/g, ""),
            program: opt.program,
            airline: opt.airline,
            origin,
            destination,
            date,
            cabin,
            points,
            taxesFees: c.fees[dir],
            currency: "USD",
            stops: opt.stops,
            durationMin: route.duration[dir] + (opt.extraMin ?? 0) + Math.floor(rand() * 20),
          });
        }
      }
    }
  }
}

// Hotels: nightly standard-room award price, null = no award availability that night.
const HOTELS = [
  { city: "NRT", cityName: "Tokyo", program: "World of Hyatt", hotelName: "Park Hyatt Tokyo", type: "fixed", off: 35000, std: 40000, peak: 45000, avail: 0.88 },
  { city: "NRT", cityName: "Tokyo", program: "World of Hyatt", hotelName: "Andaz Tokyo Toranomon Hills", type: "fixed", off: 25000, std: 30000, peak: 35000, avail: 0.88 },
  { city: "NRT", cityName: "Tokyo", program: "Hilton Honors", hotelName: "Conrad Tokyo", type: "dynamic", min: 80000, max: 130000, step: 1000, avail: 0.97 },
  { city: "NRT", cityName: "Tokyo", program: "Marriott Bonvoy", hotelName: "The Tokyo EDITION, Toranomon", type: "dynamic", min: 70000, max: 125000, step: 500, avail: 0.97 },
  { city: "NRT", cityName: "Tokyo", program: "IHG One Rewards", hotelName: "ANA InterContinental Tokyo", type: "dynamic", min: 50000, max: 95000, step: 500, avail: 0.97 },
  { city: "LHR", cityName: "London", program: "World of Hyatt", hotelName: "Hyatt Regency London - The Churchill", type: "fixed", off: 20000, std: 25000, peak: 30000, avail: 0.88 },
  { city: "LHR", cityName: "London", program: "Hilton Honors", hotelName: "Conrad London St. James", type: "dynamic", min: 70000, max: 110000, step: 1000, avail: 0.97 },
  { city: "LHR", cityName: "London", program: "Marriott Bonvoy", hotelName: "The London EDITION", type: "dynamic", min: 80000, max: 120000, step: 500, avail: 0.97 },
  { city: "LHR", cityName: "London", program: "IHG One Rewards", hotelName: "Kimpton Fitzroy London", type: "dynamic", min: 50000, max: 90000, step: 500, avail: 0.97 },
  { city: "HNL", cityName: "Honolulu", program: "World of Hyatt", hotelName: "Hyatt Regency Waikiki Beach Resort & Spa", type: "fixed", off: 20000, std: 25000, peak: 30000, avail: 0.88, feesPerNight: 50 },
  { city: "HNL", cityName: "Honolulu", program: "Hilton Honors", hotelName: "Hilton Hawaiian Village Waikiki Beach Resort", type: "dynamic", min: 70000, max: 110000, step: 1000, avail: 0.97, feesPerNight: 55 },
  { city: "HNL", cityName: "Honolulu", program: "Marriott Bonvoy", hotelName: "The Royal Hawaiian, a Luxury Collection Resort", type: "dynamic", min: 85000, max: 130000, step: 500, avail: 0.97, feesPerNight: 47 },
  { city: "HNL", cityName: "Honolulu", program: "Marriott Bonvoy", hotelName: "Sheraton Waikiki Beach Resort", type: "dynamic", min: 60000, max: 95000, step: 500, avail: 0.97, feesPerNight: 47 },
];

const hotels = HOTELS.map(({ avail, off, std, peak, min, max, step, type, ...h }) => {
  const nightly = [];
  for (let i = 0; i < DAYS; i++) {
    const date = addDays(startDate, i);
    const day = new Date(date + "T00:00:00Z").getUTCDay();
    const isPk = isPeak(date, h.city);
    const weekend = day === 5 || day === 6;
    if (rand() > avail * (isPk ? 0.8 : 1)) {
      nightly.push(null);
    } else if (type === "fixed") {
      nightly.push(isPk ? peak : weekend || rand() < 0.4 ? std : off);
    } else {
      let x = rand() ** 1.5;
      if (isPk) x = Math.min(1, x + 0.4);
      if (weekend) x = Math.min(1, x + 0.15);
      nightly.push(round(min + (max - min) * x, step));
    }
  }
  return { ...h, feesPerNight: h.feesPerNight ?? 0, nightly };
});

const meta = { startDate, endDate: addDays(startDate, DAYS - 1), generatedAt: new Date().toISOString() };
mkdirSync("data/mock", { recursive: true });
writeFileSync("data/mock/flights.json", JSON.stringify({ meta, flights }));
writeFileSync("data/mock/hotels.json", JSON.stringify({ meta, hotels }));
console.log(`Wrote ${flights.length} flights and ${hotels.length} hotels (${meta.startDate} to ${meta.endDate}).`);
