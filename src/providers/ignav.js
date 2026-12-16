// Ignav : prix en direct avec choix du pays (market). Gratuit : 1 000 requêtes au total, puis HTTP 402 sans carte.
import { reserve } from '../budget.js';
import { postJSON } from '../http.js';

const carrierName = (c) => (typeof c === 'string' ? c : c?.name || c?.code || '?');

export default {
  id: 'ignav', label: 'Ignav', budgetKey: 'ignav', markets: 'all',
  enabled: () => !!process.env.IGNAV_KEY,
  supports: (q) => !!q.returnDate, // seul l'aller-retour est branché
  async search({ from, to, date, returnDate, market }) {
    reserve('ignav');
    const j = await postJSON('https://ignav.com/api/fares/round-trip',
      { origin: from, destination: to, departure_date: date, return_date: returnDate, market: market.code },
      { headers: { 'x-api-key': process.env.IGNAV_KEY } });
    return (j.itineraries || []).filter((it) => it.price?.amount).map((it) => {
      const seg = it.outbound?.segments || [];
      return {
        site: 'Ignav', carrier: carrierName(it.outbound?.carrier ?? seg[0]?.operating_carrier_name ?? seg[0]?.marketing_carrier_code),
        stops: Math.max(0, seg.length - 1), durationMin: it.outbound?.duration_minutes,
        price: it.price.amount, currency: it.price.currency, url: null,
      };
    });
  },
};
