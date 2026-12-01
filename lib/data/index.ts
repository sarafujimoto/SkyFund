import { mockSource } from "./mock-source";
import type { AwardDataSource } from "./source";
import { withCaptures } from "./with-captures";

// The one place the app picks a data source: captured real results layered
// over mock data. Later the mock base becomes chart/cash-price estimates,
// or another provider behind the same interface.
const source = withCaptures(mockSource);

export function getDataSource(): AwardDataSource {
  return source;
}

export type { AwardDataSource, FlightQuery, HotelQuery } from "./source";
