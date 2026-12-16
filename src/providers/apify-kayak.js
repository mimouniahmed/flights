// KAYAK via l'outil Apify "automation-lab/kayak-flights-scraper" : un site KAYAK par pays,
// et pour chaque vol, le prix de chaque site vendeur (compagnie, Expedia, Trip.com…).
// Coût (offre gratuite) : 0,05 $ par lancement + 0,0005 $ par itinéraire. Plafond par lancement : 0,07 $.
import { runActor } from './apify.js';

const SITES = { FR: 'kayak.fr', JP: 'kayak.co.jp', US: 'kayak.com', GB: 'kayak.co.uk', IN: 'kayak.co.in', BR: 'kayak.com.br',
  TR: 'kayak.com.tr', MX: 'kayak.com.mx', AU: 'kayak.com.au', ZA: 'za.kayak.com', KR: 'kayak.co.kr', PL: 'kayak.pl', CA: 'ca.kayak.com' };
const MAX_ROWS = 15, OPTIONS = 8, MAX_USD = 0.07;
const pick = (o, ...k) => k.map((x) => o?.[x]).find((v) => v != null && v !== '');

export default {
  id: 'apify-kayak', label: 'KAYAK (Apify)', budgetKey: 'apify', markets: 'list',
  enabled: () => !!process.env.APIFY_TOKEN,
  supports: (q) => !!SITES[q.market.code],
  async search({ from, to, date, returnDate, market }) {
    const items = await runActor('automation-lab~kayak-flights-scraper', {
      origin: from, destination: to, departureDate: date, ...(returnDate ? { returnDate } : {}),
      kayakSite: SITES[market.code], cabinClass: 'economy', adults: 1, sortBy: 'price', maxItinerariesPerSearch: MAX_ROWS,
    }, MAX_USD, 240);
    const out = [];
    for (const it of items.filter((x) => x.price)) {
      const base = { carrier: it.airlines?.[0] || '?', stops: it.stops ?? 0, durationMin: it.durationMinutes, currency: it.currency || market.currency };
      const opts = (it.bookingOptions || []).filter((b) => pick(b, 'price', 'totalPrice')).slice(0, OPTIONS);
      if (!opts.length) out.push({ ...base, site: (it.providerName || 'KAYAK') + ' · KAYAK', price: it.price, url: it.bookingUrl || it.itineraryUrl || null });
      for (const b of opts) out.push({ ...base, site: (pick(b, 'providerName', 'provider', 'name') || '?') + ' · KAYAK',
        price: pick(b, 'price', 'totalPrice'), currency: pick(b, 'currency') || base.currency, url: pick(b, 'bookingUrl', 'url', 'link') || null });
    }
    return out;
  },
};
