// FlightPowers cheapest_dates (RapidAPI) : 1 requête = 61 jours de départ max, pour UN nombre de nuits (1-30).
import { reserve } from '../budget.js';
import { postJSON } from '../http.js';
import { place } from '../places.js';
import { chunks, range, pool } from '../util.js';
import { FP_HOST, fpHeaders } from '../providers/flightpowers.js';

const jobs = ({ start, end, minDays, maxDays }) =>
  chunks(start, end, 61).flatMap((c) => range(minDays, Math.min(maxDays, 30)).map((nights) => ({ ...c, nights })));

export default {
  id: 'flightpowers', label: 'Google Flights (FlightPowers)', budgetKey: 'flightpowers',
  enabled: () => !!process.env.RAPIDAPI_KEY && process.env.FLIGHTPOWERS_ENABLED !== 'false',
  estimate: (q) => jobs(q).length,
  async scan({ from, to, ...q }) {
    const res = await pool(jobs(q), 2, async (c) => {
      reserve('flightpowers');
      const j = await postJSON(`https://${FP_HOST}/api/google_flights/cheapest_dates/v1`, {
        from_airport: place(from).main, to_airport: place(to).main, departure_date_from: c.start, departure_date_to: c.end,
        nights: c.nights, adults: 1, currency: 'EUR',
      }, { headers: fpHeaders(), timeout: 60000 });
      return (j.dates || []).filter((d) => d.price && d.return_date)
        .map((d) => ({ departure: d.departure_date, return: d.return_date, price: d.price, currency: 'EUR' }));
    });
    return res.flat();
  },
};
