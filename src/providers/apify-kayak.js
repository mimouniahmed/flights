// KAYAK via l'outil Apify "automation-lab/kayak-flights-scraper" : un site KAYAK par pays,
// et pour chaque vol, le prix de chaque site vendeur (compagnie, Expedia, Trip.com…).
// Coût (offre gratuite) : 0,05 $ par lancement + 0,0005 $ par itinéraire. Tous les trajets d'un pays dans UN lancement.
import { runActor } from './apify.js';
import { cityPairs, metroOrAirport } from '../places.js';
import { ROUTE_LIMITS } from '../config.js';
import { omittedPairs } from './ignav.js';

const SITES = { FR: 'kayak.fr', JP: 'kayak.co.jp', US: 'kayak.com', GB: 'kayak.co.uk', IN: 'kayak.co.in', BR: 'kayak.com.br',
  TR: 'kayak.com.tr', MX: 'kayak.com.mx', AU: 'kayak.com.au', ZA: 'za.kayak.com', KR: 'kayak.co.kr', PL: 'kayak.pl', CA: 'ca.kayak.com' };
const MAX_ROWS = 15, OPTIONS = 8;
const pick = (o, ...k) => k.map((x) => o?.[x]).find((v) => v != null && v !== '');
const pairs = (q) => cityPairs(q.from, q.to, ROUTE_LIMITS['apify-kayak']);
const routeOf = (it, fallback) => {
  const seg = it.legs?.[0]?.segments;
  if (seg?.length) { const a = pick(seg[0], 'origin', 'from', 'departureAirport'), b = pick(seg.at(-1), 'destination', 'to', 'arrivalAirport');
    if (typeof a === 'string' && typeof b === 'string') return `${a}→${b}`; }
  const m = /flights\/([A-Z]{3})-([A-Z]{3})/.exec(it.searchUrl || '');
  return m ? `${m[1]}→${m[2]}` : fallback;
};

export default {
  id: 'apify-kayak', label: 'KAYAK (Apify)', budgetKey: 'apify', markets: 'list',
  enabled: () => !!process.env.APIFY_TOKEN,
  supports: (q) => !!SITES[q.market.code],
  routes: (q) => ({ searched: pairs(q).map((p) => p.label), omitted: omittedPairs(q, ROUTE_LIMITS['apify-kayak']) }),
  async search({ from, to, date, returnDate, market }) {
    const ps = pairs({ from, to });
    const maxUsd = Math.round((0.05 + 0.0005 * MAX_ROWS * ps.length + 0.01) * 1000) / 1000;
    const items = await runActor('automation-lab~kayak-flights-scraper', {
      routes: ps.map(({ o, d }) => ({ origin: metroOrAirport(o), destination: metroOrAirport(d), departureDate: date, ...(returnDate ? { returnDate } : {}) })),
      kayakSite: SITES[market.code], cabinClass: 'economy', adults: 1, sortBy: 'price', maxItinerariesPerSearch: MAX_ROWS,
    }, maxUsd, 300);
    const out = [];
    for (const it of items.filter((x) => x.price)) {
      const base = { route: routeOf(it, ps.length === 1 ? ps[0].label : '?'), carrier: it.airlines?.[0] || '?', stops: it.stops ?? 0,
        durationMin: it.durationMinutes, currency: it.currency || market.currency };
      const opts = (it.bookingOptions || []).filter((b) => pick(b, 'price', 'totalPrice')).slice(0, OPTIONS);
      if (!opts.length) out.push({ ...base, site: (it.providerName || 'KAYAK') + ' · KAYAK', price: it.price, url: it.bookingUrl || it.itineraryUrl || null });
      for (const b of opts) out.push({ ...base, site: (pick(b, 'providerName', 'provider', 'name') || '?') + ' · KAYAK',
        price: pick(b, 'price', 'totalPrice'), currency: pick(b, 'currency') || base.currency, url: pick(b, 'bookingUrl', 'url', 'link') || null });
    }
    return out;
  },
};
