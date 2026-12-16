// Ignav cheapest-dates : 1 requête = 31 jours de départ max, pour UNE durée de séjour.
import { reserve } from '../budget.js';
import { postJSON } from '../http.js';
import { chunks, range, pool } from '../util.js';

const jobs = ({ start, end, minDays, maxDays }) =>
  chunks(start, end, 31).flatMap((c) => range(minDays, maxDays).map((stay) => ({ ...c, stay })));

export default {
  id: 'ignav', label: 'Ignav (prix en direct)', budgetKey: 'ignav',
  enabled: () => !!process.env.IGNAV_KEY,
  estimate: (q) => jobs(q).length,
  async scan({ from, to, market, ...q }) {
    const res = await pool(jobs(q), 3, async (c) => {
      reserve('ignav');
      const j = await postJSON('https://ignav.com/api/fares/cheapest-dates', {
        origin: from, destination: to, departure_date_range: { start: c.start, end: c.end }, stay_days: c.stay, market: market.code,
      }, { headers: { 'x-api-key': process.env.IGNAV_KEY }, timeout: 60000 });
      return (j.dates || []).filter((d) => d.price?.amount && d.return_date)
        .map((d) => ({ departure: d.departure_date, return: d.return_date, price: d.price.amount, currency: d.price.currency }));
    });
    return res.flat();
  },
};
