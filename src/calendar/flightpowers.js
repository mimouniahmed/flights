// FlightPowers cheapest_dates (RapidAPI) : 1 requête = 61 jours de départ max, pour UN nombre de nuits (1-30).
import { reserve } from '../budget.js';
import { postJSON } from '../http.js';
import { airportPairs } from '../places.js';
import { ROUTE_LIMITS } from '../config.js';
import { chunks, range, pool } from '../util.js';
import { FP_HOST, fpHeaders } from '../providers/flightpowers.js';

const routes = (q) => airportPairs(q.from, q.to, ROUTE_LIMITS.calFlightpowers);
const jobs = (q) => routes(q).flatMap((r) =>
  chunks(q.start, q.end, 61).flatMap((c) => range(q.minDays, Math.min(q.maxDays, 30)).map((nights) => ({ ...c, nights, r }))));

export default {
  id: 'flightpowers', label: 'Google Flights (FlightPowers)', budgetKey: 'flightpowers',
  enabled: () => !!process.env.RAPIDAPI_KEY && process.env.FLIGHTPOWERS_ENABLED !== 'false',
  estimate: (q) => jobs(q).length,
  routes: (q) => { const n = airportPairs(q.from, q.to).length - ROUTE_LIMITS.calFlightpowers; return { searched: routes(q).map((r) => r.label), omitted: n > 0 ? [`${n} couple(s) d'aéroports non cherché(s) (limite ${ROUTE_LIMITS.calFlightpowers})`] : [] }; },
  async scan(q) {
    const res = await pool(jobs(q), 2, async (c) => {
      reserve('flightpowers');
      const j = await postJSON(`https://${FP_HOST}/api/google_flights/cheapest_dates/v1`, {
        from_airport: c.r.a, to_airport: c.r.b, departure_date_from: c.start, departure_date_to: c.end,
        nights: c.nights, adults: 1, currency: 'EUR',
      }, { headers: fpHeaders(), timeout: 60000 });
      return (j.dates || []).filter((d) => d.price && d.return_date)
        .map((d) => ({ departure: d.departure_date, return: d.return_date, price: d.price, currency: 'EUR', route: c.r.label }));
    });
    return res.flat();
  },
};
