// Skyscanner via l'outil Apify "lergassy/skyscanner-flights-scraper" : choix du pays (market) et liste des agences.
// Coût (offre gratuite) : 0,004 $ par trajet cherché + 0,0008 $ par itinéraire.
// Un lancement par couple de villes, plafonné à 0,03 $ chacun.
import { runActor } from './apify.js';
import { cityPairs, skyCode } from '../places.js';
import { ROUTE_LIMITS } from '../config.js';
import { omittedPairs } from './ignav.js';
import { pool } from '../util.js';

const MAX_ROWS = 15, AGENTS = 5, MAX_USD = 0.03;
const skyMarket = (c) => (c === 'GB' ? 'UK' : c);
const pairs = (q) => cityPairs(q.from, q.to, ROUTE_LIMITS['apify-skyscanner']);

export default {
  id: 'apify-skyscanner', label: 'Skyscanner (Apify)', budgetKey: 'apify', markets: 'list',
  enabled: () => !!process.env.APIFY_TOKEN,
  routes: (q) => ({ searched: pairs(q).map((p) => p.label), omitted: omittedPairs(q, ROUTE_LIMITS['apify-skyscanner']) }),
  async search({ from, to, date, returnDate, market }) {
    const res = await pool(pairs({ from, to }), 3, async ({ o, d, label }) => {
      const items = await runActor('lergassy~skyscanner-flights-scraper', {
        origin: skyCode(o), destination: skyCode(d), departureDate: date, returnDate: returnDate || '',
        mode: 'flights', adults: 1, cabinClass: 'economy', sortBy: 'cheapest', maxResultsPerSearch: MAX_ROWS,
        maxAgentsPerFlight: AGENTS, market: skyMarket(market.code), currency: market.currency, locale: 'en-US',
        includeRunSummary: false,
      }, MAX_USD);
      const out = [];
      for (const it of items.filter((x) => x.type !== 'notice' && x.price)) {
        const seg = it.legs?.[0]?.segments;
        const route = seg?.length ? `${seg[0].origin || o.code}→${seg.at(-1).destination || d.code}` : label;
        const base = { route, carrier: it.airlines?.[0] || '?', stops: it.stops ?? 0, durationMin: it.durationMinutes, currency: it.currency || market.currency };
        const agents = (it.agents || []).filter((a) => a.price);
        if (!agents.length) out.push({ ...base, site: (it.cheapestAgent || 'Skyscanner') + ' · Skyscanner', price: it.price, url: it.bookingUrl || it.searchUrl || null });
        for (const a of agents) out.push({ ...base, site: a.name + ' · Skyscanner', price: a.price, url: a.bookingUrl || null, selfTransfer: !!it.isSelfTransfer });
      }
      return out;
    });
    return res.flat();
  },
};
