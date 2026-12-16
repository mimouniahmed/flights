// Ignav cheapest-dates : 1 requête = 31 jours de départ max, pour UNE durée de séjour.
import { reserve } from '../budget.js';
import { postJSON } from '../http.js';
import { chunks, range, pool } from '../util.js';
import { cityPairs, metroOrAirport } from '../places.js';
import { ROUTE_LIMITS } from '../config.js';
import { omittedPairs } from '../providers/ignav.js';

const routes = (q) => cityPairs(q.from, q.to, ROUTE_LIMITS.calIgnav);

const jobs = (q) => routes(q).flatMap((r) =>
  chunks(q.start, q.end, 31).flatMap((c) => range(q.minDays, q.maxDays).map((stay) => ({ ...c, stay, r }))));

export default {
  id: 'ignav', label: 'Ignav (prix en direct)', budgetKey: 'ignav',
  enabled: () => !!process.env.IGNAV_KEY,
  estimate: (q) => jobs(q).length,
  routes: (q) => ({ searched: routes(q).map((r) => r.label), omitted: omittedPairs(q, ROUTE_LIMITS.calIgnav) }),
  async scan({ market, ...q }) {
    const res = await pool(jobs(q), 3, async (c) => {
      reserve('ignav');
      const j = await postJSON('https://ignav.com/api/fares/cheapest-dates', {
        origin: metroOrAirport(c.r.o), destination: metroOrAirport(c.r.d), departure_date_range: { start: c.start, end: c.end }, stay_days: c.stay, market: market.code,
      }, { headers: { 'x-api-key': process.env.IGNAV_KEY }, timeout: 60000 });
      return (j.dates || []).filter((d) => d.price?.amount && d.return_date)
        .map((d) => ({ departure: d.departure_date, return: d.return_date, price: d.price.amount, currency: d.price.currency, route: c.r.label }));
    });
    return res.flat();
  },
};
