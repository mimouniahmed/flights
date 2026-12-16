// Ignav : prix en direct avec choix du pays (market). Gratuit : 1 000 requêtes au total, puis HTTP 402 sans carte.
// 1 requête par couple de villes (codes "métro" PAR, TYO, OSA couvrant tous leurs aéroports).
import { reserve } from '../budget.js';
import { postJSON } from '../http.js';
import { cityPairs, metroOrAirport } from '../places.js';
import { ROUTE_LIMITS } from '../config.js';
import { pool } from '../util.js';

const carrierName = (c) => (typeof c === 'string' ? c : c?.name || c?.code || '?');
const pairs = (q) => cityPairs(q.from, q.to, ROUTE_LIMITS.ignav);

export default {
  id: 'ignav', label: 'Ignav', budgetKey: 'ignav', markets: 'list',
  enabled: () => !!process.env.IGNAV_KEY,
  supports: (q) => !!q.returnDate, // seul l'aller-retour est branché
  routes: (q) => ({ searched: pairs(q).map((p) => p.label), omitted: omittedPairs(q, ROUTE_LIMITS.ignav) }),
  async search({ from, to, date, returnDate, market }) {
    const res = await pool(pairs({ from, to }), 2, async ({ o, d, label }) => {
      reserve('ignav');
      const j = await postJSON('https://ignav.com/api/fares/round-trip',
        { origin: metroOrAirport(o), destination: metroOrAirport(d), departure_date: date, return_date: returnDate, market: market.code },
        { headers: { 'x-api-key': process.env.IGNAV_KEY } });
      return (j.itineraries || []).filter((it) => it.price?.amount).map((it) => {
        const seg = it.outbound?.segments || [];
        return {
          site: 'Ignav', route: label, carrier: carrierName(it.outbound?.carrier ?? seg[0]?.operating_carrier_name ?? seg[0]?.marketing_carrier_code),
          stops: Math.max(0, seg.length - 1), durationMin: it.outbound?.duration_minutes,
          price: it.price.amount, currency: it.price.currency, url: null,
        };
      });
    });
    return res.flat();
  },
};

export function omittedPairs(q, cap) {
  const n = cityPairs(q.from, q.to).length - cap;
  return n > 0 ? [`${n} trajet(s) non cherché(s) (limite ${cap})`] : [];
}
