import Form from "next/form";
import { AIRPORTS } from "@/config/airports";
import { ALL_CARDS, CARD_NAMES, type CardCurrency } from "@/config/transfer-partners";
import { CABIN_LABELS } from "@/lib/types";
import type { RoundTripQuery } from "@/lib/round-trip";


const label = "block text-xs font-medium text-slate-500 mb-1";
const input = "w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm";

export function SearchForm({ query, cards }: { query: RoundTripQuery; cards: CardCurrency[] }) {
  return (
    <Form action="/" className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-3 lg:grid-cols-7">
      <div>
        <label className={label} htmlFor="from">From</label>
        <select id="from" name="from" defaultValue={query.origin} className={input}>
          {Object.entries(AIRPORTS).map(([code, name]) => (
            <option key={code} value={code}>{name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={label} htmlFor="to">To</label>
        <select id="to" name="to" defaultValue={query.destination} className={input}>
          {Object.entries(AIRPORTS).map(([code, name]) => (
            <option key={code} value={code}>{name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={label} htmlFor="depart">Depart</label>
        <input id="depart" name="depart" type="date" defaultValue={query.departDate} className={input} />
      </div>
      <div>
        <label className={label} htmlFor="return">Return</label>
        <input id="return" name="return" type="date" defaultValue={query.returnDate} className={input} />
      </div>
      <div>
        <label className={label} htmlFor="flex">Flexible dates</label>
        <select id="flex" name="flex" defaultValue={query.flexDays} className={input}>
          {[0, 1, 2, 3, 5, 7].map((n) => (
            <option key={n} value={n}>{n === 0 ? "Exact dates" : `± ${n} days`}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={label} htmlFor="cabin">Cabin</label>
        <select id="cabin" name="cabin" defaultValue={query.cabin ?? ""} className={input}>
          <option value="">Any cabin</option>
          {Object.entries(CABIN_LABELS).map(([value, name]) => (
            <option key={value} value={value}>{name}</option>
          ))}
        </select>
      </div>
      <div className="flex items-end">
        <button type="submit" className="w-full rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700">
          Search
        </button>
      </div>
      <fieldset className="col-span-full flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <legend className="sr-only">Your cards</legend>
        <span className="text-xs font-medium text-slate-500">Your cards</span>
        {/* Always sent, so unchecking every card means "no cards" rather than "use the default". */}
        <input type="hidden" name="cards" value="" />
        {ALL_CARDS.map((c) => (
          <label
            key={c}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-300 px-2.5 py-1 text-xs text-slate-700 has-[:checked]:border-sky-600 has-[:checked]:bg-sky-50 has-[:checked]:text-sky-800"
          >
            <input type="checkbox" name="cards" value={c} defaultChecked={cards.includes(c)} className="accent-sky-600" />
            {CARD_NAMES[c]}
          </label>
        ))}
      </fieldset>
    </Form>
  );
}
