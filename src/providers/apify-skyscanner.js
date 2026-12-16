// Skyscanner via l'outil Apify "lergassy/skyscanner-flights-scraper" : choix du pays (market) et liste des agences.
// Coût (offre gratuite) : 0,004 $ par trajet cherché + 0,0008 $ par itinéraire. Plafond par lancement : 0,03 $.
import { runActor } from './apify.js';
import { place } from '../places.js';

const MAX_ROWS = 15, AGENTS = 5, MAX_USD = 0.03;
const skyMarket = (c) => (c === 'GB' ? 'UK' : c);

export default {
  id: 'apify-skyscanner', label: 'Skyscanner (Apify)', budgetKey: 'apify', markets: 'list',
  enabled: () => !!process.env.APIFY_TOKEN,
  async search({ from, to, date, returnDate, market }) {
    const items = await runActor('lergassy~skyscanner-flights-scraper', {
      origin: place(from).sky, destination: place(to).sky, departureDate: date, returnDate: returnDate || '',
      mode: 'flights', adults: 1, cabinClass: 'economy', sortBy: 'cheapest', maxResultsPerSearch: MAX_ROWS,
      maxAgentsPerFlight: AGENTS, market: skyMarket(market.code), currency: market.currency, locale: 'en-US',
      includeRunSummary: false,
    }, MAX_USD);
    const out = [];
    for (const it of items.filter((x) => x.type !== 'notice' && x.price)) {
      const base = { carrier: it.airlines?.[0] || '?', stops: it.stops ?? 0, durationMin: it.durationMinutes, currency: it.currency || market.currency };
      const agents = (it.agents || []).filter((a) => a.price);
      if (!agents.length) out.push({ ...base, site: (it.cheapestAgent || 'Skyscanner') + ' · Skyscanner', price: it.price, url: it.bookingUrl || it.searchUrl || null });
      for (const a of agents) out.push({ ...base, site: a.name + ' · Skyscanner', price: a.price, url: a.bookingUrl || null, selfTransfer: !!it.isSelfTransfer });
    }
    return out;
  },
};
