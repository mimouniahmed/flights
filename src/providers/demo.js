// SOURCE SIMULÉE : active uniquement quand aucune vraie source n'est configurée. Prix fictifs.
import { createHash } from 'node:crypto';
import { getRates } from '../fx.js';

const SITES = ['SimuAir', 'DemoFlights', 'FauxVol', 'MockTravel', 'ExempleVoyages', 'TestJet'];
const CARRIERS = [['Air France', 640], ['Japan Airlines', 700], ['ANA', 720], ['Air India', 560], ['Turkish Airlines', 520],
  ['Emirates', 610], ['Qatar Airways', 600], ['Finnair', 580], ['Korean Air', 590], ['Lufthansa', 650]];
const rnd = (seed) => parseInt(createHash('sha1').update(seed).digest('hex').slice(0, 8), 16) / 0xffffffff;

export default {
  id: 'demo', label: 'Démo (simulé)', simulated: true, markets: 'all',
  enabled: () => true,
  routes: (q) => ({ searched: [`${q.from}→${q.to}`], omitted: [] }),
  async search({ date, market }) {
    const { rates } = await getRates();
    const bias = 0.87 + rnd('mkt' + market.code + date) * 0.28;
    const out = [];
    for (const site of SITES) for (let i = 0; i < 2; i++) {
      const [carrier, baseEUR] = CARRIERS[Math.floor(rnd(site + i + date) * CARRIERS.length)];
      const eur = baseEUR * (0.92 + rnd(site + carrier + date) * 0.2) * bias;
      const stops = rnd(site + carrier + 's') > 0.6 ? 1 : 0;
      out.push({ site, carrier, stops, durationMin: (stops ? 17 + Math.round(rnd(carrier + site) * 8) : 13 + Math.round(rnd(carrier) * 2)) * 60,
        price: Math.round(eur * (rates[market.currency] || 1)), currency: market.currency, url: null });
    }
    return out;
  },
};
