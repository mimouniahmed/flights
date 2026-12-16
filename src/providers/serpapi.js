// Google Flights via SerpApi : vrais prix par pays (gl) et devise. Gratuit : 250 recherches/mois.
import { reserve } from '../budget.js';
import { fetchJSON } from '../http.js';
import { place } from '../places.js';

export default {
  id: 'serpapi', label: 'Google Flights (SerpApi)', budgetKey: 'serpapi', markets: 'all',
  enabled: () => !!process.env.SERPAPI_KEY,
  async search({ from, to, date, returnDate, market }) {
    const u = new URL('https://serpapi.com/search.json');
    u.search = new URLSearchParams({
      engine: 'google_flights', api_key: process.env.SERPAPI_KEY,
      departure_id: place(from).airports, arrival_id: place(to).airports,
      outbound_date: date, ...(returnDate ? { return_date: returnDate, type: '1' } : { type: '2' }),
      currency: market.currency, gl: market.code.toLowerCase(), hl: market.hl,
    });
    reserve('serpapi');
    const j = await fetchJSON(u);
    return [...(j.best_flights || []), ...(j.other_flights || [])].filter((o) => o.price).map((o) => ({
      site: 'Google Flights', carrier: o.flights?.[0]?.airline || '?',
      stops: Math.max(0, (o.flights?.length || 1) - 1), durationMin: o.total_duration,
      price: o.price, currency: market.currency, url: j.search_metadata?.google_flights_url || null,
    }));
  },
};
