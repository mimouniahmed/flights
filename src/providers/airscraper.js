// Skyscanner (non officiel) via RapidAPI "Air Scraper" (apiheya). Gratuit : ~20 requêtes/mois.
// Le paramètre returnDate n'est pas documenté publiquement : on vérifie que la réponse contient bien 2 trajets.
import { reserve } from '../budget.js';
import { fetchJSON } from '../http.js';
import { place } from '../places.js';

const HOST = 'sky-scrapper.p.rapidapi.com';
export default {
  id: 'airscraper', label: 'Skyscanner (Air Scraper)', budgetKey: 'airscraper', markets: 'list',
  enabled: () => !!process.env.RAPIDAPI_KEY && process.env.AIRSCRAPER_ENABLED !== 'false',
  supports: (q) => !!place(q.from).skyEntity && !!place(q.to).skyEntity, // évite un appel de recherche d'aéroport
  async search({ from, to, date, returnDate, market }) {
    const o = place(from), d = place(to);
    const u = new URL(`https://${HOST}/api/v1/flights/searchFlights`);
    u.search = new URLSearchParams({
      originSkyId: o.sky, destinationSkyId: d.sky, originEntityId: o.skyEntity, destinationEntityId: d.skyEntity,
      date, ...(returnDate ? { returnDate } : {}), adults: '1', cabinClass: 'economy', sortBy: 'price_low',
      currency: market.currency, market: `${market.hl}-${market.code}`, countryCode: market.code,
    });
    reserve('airscraper');
    const j = await fetchJSON(u, { headers: { 'x-rapidapi-key': process.env.RAPIDAPI_KEY, 'x-rapidapi-host': HOST } });
    return (j.data?.itineraries || [])
      .filter((it) => it.price?.raw && (!returnDate || it.legs?.length === 2))
      .map((it) => ({
        site: 'Skyscanner', carrier: it.legs?.[0]?.carriers?.marketing?.[0]?.name || '?',
        stops: it.legs?.[0]?.stopCount ?? 0, durationMin: it.legs?.[0]?.durationInMinutes,
        price: it.price.raw, currency: market.currency, url: null,
      }));
  },
};
