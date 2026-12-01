import type { CardCurrency } from "./transfer-partners";

// Where to go to book or transfer. Best effort: United and Aeroplan links
// pre-fill the award search; the rest open the program's award search page.
// Sites change their URLs, so verify these if one stops working.

type FlightLink = (origin: string, destination: string, date: string) => string;

export const FLIGHT_BOOKING: Record<string, FlightLink> = {
  "United MileagePlus": (o, d, date) =>
    `https://www.united.com/en/us/fsr/choose-flights?f=${o}&t=${d}&d=${date}&tt=1&at=1&sc=7&px=1&taxng=1&idx=1`,
  "Air Canada Aeroplan": (o, d, date) =>
    `https://www.aircanada.com/aeroplan/redeem/availability/outbound?org0=${o}&dest0=${d}&departureDate0=${date}&ADT=1&YTH=0&CHD=0&INF=0&INS=0&lang=en-CA&tripType=O&marketCode=INT`,
  "British Airways Club": () => "https://www.britishairways.com/travel/redeem/execclub/",
  "Virgin Atlantic Flying Club": () => "https://www.virginatlantic.com/flight-search/book-a-flight",
  "American AAdvantage": () => "https://www.aa.com/booking/find-flights?redeemMiles=true",
  "Air France-KLM Flying Blue": () => "https://www.flyingblue.com/en/spend/flights",
  "Avianca LifeMiles": () => "https://www.lifemiles.com/flights/search",
  "Alaska Atmos Rewards": () => "https://www.alaskaair.com/",
};

export const HOTEL_BOOKING: Record<string, string> = {
  "World of Hyatt": "https://www.hyatt.com/",
  "Hilton Honors": "https://www.hilton.com/en/",
  "Marriott Bonvoy": "https://www.marriott.com/",
  "IHG One Rewards": "https://www.ihg.com/",
};

// Where to log in and transfer points to partners.
export const TRANSFER_URLS: Record<CardCurrency, string> = {
  chase: "https://ultimaterewardspoints.chase.com/",
  amex: "https://global.americanexpress.com/rewards",
  capitalone: "https://www.capitalone.com/",
  citi: "https://www.thankyou.com/",
  bilt: "https://www.biltrewards.com/",
  wellsfargo: "https://www.wellsfargo.com/",
};
