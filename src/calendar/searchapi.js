// Calendrier Google Flights via SearchApi : 1 requête = grille aller × retour de 200 cases max.
import { reserve } from '../budget.js';
import { fetchJSON } from '../http.js';
import { place } from '../places.js';
import { addDays, pool } from '../util.js';

export function blocks(start, end, minDays, maxDays) {
  const W = maxDays - minDays + 1;
  let n = 1; while ((n + 1) * (n + W) <= 200) n++;
  const out = [];
  for (let s = start; s <= end; s = addDays(s, n)) {
    const outEnd = addDays(s, n - 1) < end ? addDays(s, n - 1) : end;
    out.push({ outStart: s, outEnd, retStart: addDays(s, minDays), retEnd: addDays(outEnd, maxDays) });
  }
  return out;
}

export default {
  id: 'searchapi', label: 'Google Flights (SearchApi)', budgetKey: 'searchapi',
  enabled: () => !!process.env.SEARCHAPI_KEY,
  estimate: ({ start, end, minDays, maxDays }) => blocks(start, end, minDays, maxDays).length,
  async scan({ from, to, start, end, minDays, maxDays, market }) {
    const res = await pool(blocks(start, end, minDays, maxDays), 3, async (b) => {
      const u = new URL('https://www.searchapi.io/api/v1/search');
      u.search = new URLSearchParams({
        engine: 'google_flights_calendar', flight_type: 'round_trip',
        departure_id: place(from).airports, arrival_id: place(to).airports,
        outbound_date: b.outStart, outbound_date_start: b.outStart, outbound_date_end: b.outEnd,
        return_date: b.retStart, return_date_start: b.retStart, return_date_end: b.retEnd,
        currency: market.currency, gl: market.code.toLowerCase(), hl: market.hl,
      });
      reserve('searchapi');
      const j = await fetchJSON(u, { headers: { authorization: 'Bearer ' + process.env.SEARCHAPI_KEY } });
      return (j.calendar || []).filter((c) => c.price && !c.has_no_flights)
        .map((c) => ({ departure: c.departure, return: c.return, price: c.price, currency: market.currency }));
    });
    return res.flat();
  },
};
