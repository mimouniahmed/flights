// Travelpayouts / Aviasales Data API : prix EN CACHE (trouvés récemment par des utilisateurs), gratuit.
// Méthode v3 prices_for_dates : une requête par (mois de départ × mois de retour).
import { reserve } from '../budget.js';
import { fetchJSON } from '../http.js';
import { addDays, monthsBetween, pool } from '../util.js';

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
  enabled: () => !!process.env.TRAVELPAYOUTS_TOKEN,
  estimate: ({ start, end, maxDays }) => pairs(start, end, maxDays).length,
  async scan({ from, to, start, end, maxDays, market }) {
    const res = await pool(pairs(start, end, maxDays), 4, async ([dm, rm]) => {
      const u = new URL('https://api.travelpayouts.com/aviasales/v3/prices_for_dates');
      u.search = new URLSearchParams({ origin: from, destination: to, departure_at: dm, return_at: rm, one_way: 'false',
        direct: 'false', unique: 'false', sorting: 'price', limit: '1000', page: '1', currency: 'eur', market: market.code.toLowerCase() });
      reserve('travelpayouts');
      const j = await fetchJSON(u, { headers: { 'x-access-token': process.env.TRAVELPAYOUTS_TOKEN } });
      return (j.data || []).filter((t) => t.price && t.departure_at && t.return_at).map((t) => ({
        departure: t.departure_at.slice(0, 10), return: t.return_at.slice(0, 10), price: t.price, currency: 'EUR',
        url: t.link ? 'https://www.aviasales.com' + t.link : null,
      }));
    });
    return res.flat();
  },
};
