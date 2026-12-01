# SkyFund
wittle project for wittle sara 


The idea
A personal web app for planning trips paid with credit card points. You search a round trip with flexible dates, pick flights and a hotel, and see the total points and fees for the whole trip. It also tells you which card's points can be transferred to book it and whether it's a good use of points.
Problems it solves
Existing award search tools (Seats.aero, PointsYeah, Roame, point.me, AwardTool) fall short in five ways:
    1.  One-way first: Searches are built around one direction, so round trips take two searches stitched together by hand.
    2.  Paywalled date range: Searching far ahead (about a year) usually needs a paid plan. Seats.aero free only covers about 60 days out.
    3.  Rigid dates: Flexible-date searching is limited or narrow.
    4.  Flights and hotels are separate: Hotel awards are on different sites, so there's no single trip total.
    5.  No value guidance: Nothing tells you whether a redemption is actually worth your points.



Core features (MVP)
    1.  Round-trip search: Origin, destination, outbound and return in a single search. Results show outbound and return options side by side with a combined points total.
    2.  Flexible dates: A ±N-day window or a whole month, shown as a calendar or price grid with the lowest points price per day.
    3.  Trip builder (flights + hotel): Add a hotel stay to the selected flights. Show the trip total: points by currency, cash taxes and fees, and nights.
    4.  Transfer partner mapping: For each result, show which of my card currencies (for example Chase Ultimate Rewards, Amex Membership Rewards, Capital One, Citi, Bilt) can transfer to the program that books it, at what ratio, and how many card points that takes.
    5.  Points-relative value badge: Compare a result to the lowest points price for the same route and cabin in the searched window. Badges like "Lowest in your dates" or "+40% vs. lowest". For fixed award chart programs, also compare to the chart's saver price.
    6.  Cash value verdict: An optional cash price field (manual entry in v1, copied from Google Flights or a hotel site) that calculates cents per point and shows Use points / Borderline / Pay cash.
    7.  How to book: Step-by-step instructions (transfer X points from card → program, then book on program site) with deep links. The app does not book anything itself.

Value logic
    • Cents per point (CPP) = (cash price − award taxes/fees) ÷ points required × 100
    • Baseline value per currency, stored in an editable settings file (starting examples: about 1.5–2.0¢ for flexible bank points). I'll tune these.
    • Verdict: CPP ≥ baseline × 1.2 → Use points; within ±20% → Borderline; below → Pay cash.
    • Points-relative: price ÷ min(price in window for same route + cabin + program group). Show as a badge. History-based "lowest ever" comes later, once the app has stored searches over time.

Data sources
    • Phase 1: mock data. Seeded JSON of realistic award flights and hotel awards for a few routes (for example SFO–NRT, SFO–LHR, SFO–HNL) across a year of dates, so the UI can be built and tested without any API.
    • Phase 2: Seats.aero Pro API for flights. Personal, non-commercial use only, about 1,000 calls/day, and the data is cached (mostly direct routes). Call it from a server-side route so the API key never reaches the browser, and cache responses locally.
    • Hotels: Harder to source. Start with mock or manual entry, and look at Rooms.aero or other options later.
    • Transfer partners: A static config file (card currency → program → ratio). Ratios and partners change, so it needs to be easy to edit. Verify against each bank's current partner list.
    • Cash prices: Manual entry in v1. Possible automated source later.

Non-goals (for now)
    • Booking or transferring points inside the app
    • Scraping airline or hotel sites (against their terms of service and fragile)
    • Accounts, multiple users, or a public launch

Suggested tech stack
    • Next.js (App Router) + TypeScript for the UI and server-side API routes
    • Tailwind CSS for styling
    • SQLite + Prisma (or Drizzle) for cached search results and saved trips. This also builds price history over time.
    • Zod for validating API responses
    • Config files for transfer partners and baseline values

Data model sketch
    • AwardFlight: program, airline, origin, destination, date, cabin, points, taxesFees, currency, stops, durationMin, source, fetchedAt
    • HotelAward: program, hotelName, city, checkIn, checkOut, pointsPerNight, totalPoints, cashFees, source
    • TransferPartner: cardCurrency, program, ratio, transferTime, notes
    • Trip: outbound, return, hotel, cashPrices, computed totals and verdict
    • UserSettings: my card balances and baseline values

Build phases
    1.  Scaffold + mock data: Project setup, seed data, round-trip search with flexible dates, results list.
    2.  Value features: Transfer partner mapping, points-relative badges, cash price input + CPP verdict.
    3.  Trip builder: Add hotel, trip totals, how-to-book steps, save trips.
    4.  Real data: Seats.aero API behind a server route, caching, error handling, rate-limit tracking.
    5.  Polish: Calendar or price grid view, filters (cabin, stops, program, max points), my point balances ("can I afford this trip?").
    
Open questions
    • Which cards and point balances do I have? This decides which transfer partners to set up first.
    • Which routes or trips do I care about most for the seed data?
    • Is the Seats.aero Pro API ($10/month) worth it, or should mock or manual data be enough for a while?
    • Where should hotel award data come from?
## Running locally (Phase 1)

    npm install
    npm run dev            # http://localhost:3000
    npm run mock:generate  # regenerate data/mock/*.json (12 months starting today)

Code layout:
- `lib/data/source.ts`: the `AwardDataSource` interface. All data access goes through it.
- `lib/data/mock-source.ts`: the mock implementation that reads `data/mock/*.json`.
- `lib/data/index.ts`: `getDataSource()`, the one place to switch to Seats.aero later.
- `lib/round-trip.ts`: round-trip search (two one-way searches over a ±N-day window), cheapest pair, and totals.
- `lib/resolve-search.ts`: turns the URL's search params into the full trip state (flights, hotel, cards, cash prices). The whole trip lives in the URL, so it can be bookmarked or shared.
- `lib/trip.ts`: trip builder (Phase 3): totals by card, verdicts, how-to-book steps.
- `lib/db.ts`: local SQLite database at `data/skyfund.db` (git-ignored): saved trips, captures, page snapshots.
- `lib/trips-store.ts` + `app/actions.ts`: saved trips and the save/delete server actions. `/trips` lists them.
- Capturing real results (Phase 4): `/capture` installs the **Save to SkyFund** bookmarklet. On an airline results page it sends the page text to `/capture` (`components/CaptureClient.tsx`), `lib/capture/parse.ts` pulls out prices, you review them, and `app/capture/actions.ts` saves them. `lib/data/with-captures.ts` layers fresh captures (≤ 14 days, `CAPTURE_MAX_AGE_DAYS`) over the mock data. The search page's "Check real availability" links open each program's award search.
- `config/portals.ts`: card travel portal values (¢ per point) for "any hotel" estimates. To be calibrated by the Chase portal test.
- `config/booking-links.ts`: program booking pages and bank transfer pages.
- `app/page.tsx` + `components/`: search form, flight lists, trip summary, hotel picker.
- `lib/value.ts`: transfer options, points-relative and saver badges, cents-per-point verdict (Phase 2).
- `config/transfer-partners.ts`: card → program partners and ratios. Verify against the banks' current lists.
- `config/settings.ts`: default cards (Chase + Bilt) and baseline ¢/point values. Users pick their own cards in the search form; the choice is saved in the URL as `?cards=chase,bilt`.
- `config/award-charts.ts`: saver prices for fixed award chart programs.
- `scripts/generate-mock-data.mjs`: the seeded mock data generator. Prices are rough approximations, not real availability.
