// Google Flights via SerpApi : vrais prix par pays (gl) et devise. Gratuit : 250 recherches/mois.
// Plusieurs aéroports par requête (jusqu'à ROUTE_LIMITS.serpapiAirports de chaque côté).
import { reserve } from '../budget.js';
import { fetchJSON } from '../http.js';
import { airportList } from '../places.js';
import { ROUTE_LIMITS } from '../config.js';

const lists = (q) => [airportList(q.from, ROUTE_LIMITS.serpapiAirports), airportList(q.to, ROUTE_LIMITS.serpapiAirports)];

export default {
  id: 'serpapi', label: 'Google Flights (SerpApi)', budgetKey: 'serpapi', markets: 'all',
  enabled: () => !!process.env.SERPAPI_KEY,
  routes: (q) => { const [o, d] = lists(q); return { searched: [`${o.list}→${d.list}`], omitted: o.omitted + d.omitted ? [`${o.omitted + d.omitted} aéroport(s) au-delà de ${ROUTE_LIMITS.serpapiAirports}`] : [] }; },
  async search({ from, to, date, returnDate, market }) {
    const [o, d] = lists({ from, to });
    const u = new URL('https://serpapi.com/search.json');
    u.search = new URLSearchParams({
      engine: 'google_flights', api_key: process.env.SERPAPI_KEY,
      departure_id: o.list, arrival_id: d.list,
      outbound_date: date, ...(returnDate ? { return_date: returnDate, type: '1' } : { type: '2' }),
      currency: market.currency, gl: market.code.toLowerCase(), hl: 'fr', // la langue ne change pas le prix ; le pays (gl), si
    });
    reserve('serpapi');
    const j = await fetchJSON(u);
    return [...(j.best_flights || []), ...(j.other_flights || [])].filter((x) => x.price).map((x) => ({
      site: 'Google Flights', carrier: x.flights?.[0]?.airline || '?',
      route: `${x.flights?.[0]?.departure_airport?.id || '?'}→${x.flights?.at(-1)?.arrival_airport?.id || '?'}`,
      stops: Math.max(0, (x.flights?.length || 1) - 1), durationMin: x.total_duration,
      price: x.price, currency: market.currency, url: j.search_metadata?.google_flights_url || null,
    }));
  },
};
