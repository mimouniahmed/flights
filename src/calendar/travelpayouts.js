// Travelpayouts / Aviasales Data API : prix EN CACHE (trouvés récemment par des utilisateurs), gratuit.
// Méthode v3 prices_for_dates : une requête par (mois de départ × mois de retour).
import { reserve } from '../budget.js';
import { fetchJSON } from '../http.js';
import { addDays, monthsBetween, pool } from '../util.js';
import { cityPairs } from '../places.js';
import { ROUTE_LIMITS } from '../config.js';
import { omittedPairs } from '../providers/ignav.js';

const routes = (q) => cityPairs(q.from, q.to, ROUTE_LIMITS.calTravelpayouts);

const lastDay = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10); };
function pairs(start, end, maxDays) {
  const out = [];
  for (const dm of monthsBetween(start, end)) {
    const lastDep = lastDay(dm) < end ? lastDay(dm) : end;
    for (const rm of monthsBetween(dm + '-01', addDays(lastDep, maxDays))) out.push([dm, rm]);
  }
  return out;
}

export default {
  id: 'travelpayouts', label: 'Aviasales (Travelpayouts, prix en cache)', budgetKey: 'travelpayouts', free: true,
  marketAware: false, // testé le 16/12/2026 : le paramètre market ne change pas les prix
  enabled: () => !!process.env.TRAVELPAYOUTS_TOKEN,
  estimate: (q) => routes(q).length * pairs(q.start, q.end, q.maxDays).length,
  routes: (q) => ({ searched: routes(q).map((r) => r.label), omitted: omittedPairs(q, ROUTE_LIMITS.calTravelpayouts) }),
  async scan({ from, to, start, end, maxDays, market }) {
    const jobs = routes({ from, to }).flatMap((r) => pairs(start, end, maxDays).map(([dm, rm]) => ({ r, dm, rm })));
    const res = await pool(jobs, 4, async ({ r, dm, rm }) => {
      const u = new URL('https://api.travelpayouts.com/aviasales/v3/prices_for_dates');
      u.search = new URLSearchParams({ origin: r.o.city, destination: r.d.city, departure_at: dm, return_at: rm, one_way: 'false',
        direct: 'false', unique: 'false', sorting: 'price', limit: '1000', page: '1', currency: 'eur', market: market.code.toLowerCase() });
      reserve('travelpayouts');
      const j = await fetchJSON(u, { headers: { 'x-access-token': process.env.TRAVELPAYOUTS_TOKEN } });
      return (j.data || []).filter((t) => t.price && t.departure_at && t.return_at).map((t) => ({
        departure: t.departure_at.slice(0, 10), return: t.return_at.slice(0, 10), price: t.price, currency: 'EUR',
        route: `${t.origin_airport || r.o.code}→${t.destination_airport || r.d.code}`, seller: t.gate || null,
        url: t.link ? 'https://www.aviasales.com' + t.link : null,
      }));
    });
    return res.flat();
  },
};
