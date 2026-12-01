import type { CardCurrency } from "./transfer-partners";

// Card travel portals: book (almost) any hotel and pay with card points at
// a set value per point. Points needed ≈ cash price ÷ (cpp / 100).
//
// These values are from memory, vary by card product, and change. Some
// portals (e.g. Chase "Points Boost") price select hotels higher. The planned
// Chase portal test will calibrate `chase`; check the others the same way.

export type Portal = { name: string; cpp: number; url: string; notes?: string };

export const PORTALS: Record<CardCurrency, Portal> = {
  chase: {
    name: "Chase Travel",
    cpp: 1.0,
    url: "https://ultimaterewardspoints.chase.com/",
    notes: "Older Sapphire Reserve/Preferred accounts may get 1.5¢/1.25¢ for a transition period; Points Boost hotels can be up to ~2¢.",
  },
  amex: { name: "Amex Travel", cpp: 0.7, url: "https://www.amextravel.com/", notes: "Hotels via Pay with Points are about 0.7¢." },
  capitalone: { name: "Capital One Travel", cpp: 1.0, url: "https://travel.capitalone.com/" },
  citi: { name: "Citi Travel", cpp: 1.0, url: "https://www.thankyou.com/", notes: "verify" },
  bilt: { name: "Bilt Travel", cpp: 1.0, url: "https://www.biltrewards.com/", notes: "verify" },
  wellsfargo: { name: "Wells Fargo Rewards travel", cpp: 1.0, url: "https://www.wellsfargo.com/", notes: "verify" },
};
