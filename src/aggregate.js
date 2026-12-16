import { activeProviders } from './providers/index.js';
import { MARKETS, marketByCode } from './markets.js';
import { PROVIDER_MARKETS } from './config.js';
import { getRates, toEUR } from './fx.js';
import { cached } from './cache.js';
import { pool } from './util.js';
import { placeLabel } from './places.js';

// Pays interrogés pour une source donnée.
function marketsFor(p, selected) {
  if (p.markets === 'single') return [marketByCode('FR')];
  if (p.markets === 'list') {
    const allowed = PROVIDER_MARKETS[p.id] || ['FR'];
    return selected.filter((m) => allowed.includes(m.code));
  }
  return selected;
}

export async function aggregate({ from, to, date, returnDate, markets }) {
  const fx = await getRates();
  const selected = markets?.length ? markets.map(marketByCode).filter(Boolean) : MARKETS;
  const providers = activeProviders();
  const jobs = [], skipped = [], coverage = [];
  for (const p of providers) {
    const ms = marketsFor(p, selected).filter((market) => !p.supports || p.supports({ from, to, date, returnDate, market }));
    if (p.routes && ms.length) coverage.push({ provider: p.id, label: p.label, markets: ms.map((m) => m.code), ...p.routes({ from, to }) });
  }
  for (const p of providers) for (const market of marketsFor(p, selected)) {
    const q = { from, to, date, returnDate, market };
    if (p.supports && !p.supports(q)) { skipped.push({ provider: p.id, market: market.code }); continue; }
    jobs.push({ p, q });
  }

  const errors = [];
  let calls = 0, cacheHits = 0;
  const settled = await pool(jobs, 6, async ({ p, q }) => {
    try {
      const { value, cached: hit } = await cached(JSON.stringify([p.id, from, to, date, returnDate, q.market.code]), () => p.search(q));
      hit ? cacheHits++ : calls++;
      return value.map((o) => ({ ...o, provider: p.id, providerLabel: p.label, simulated: !!p.simulated, market: q.market.code,
        priceEUR: toEUR(o.price, o.currency, fx.rates) })).filter((o) => o.priceEUR != null);
    } catch (e) {
      errors.push({ provider: p.id, market: q.market.code, budget: e.name === 'BudgetError', error: String(e.message || e) });
      return [];
    }
  });
  const offers = settled.flat().sort((a, b) => a.priceEUR - b.priceEUR);

  const byMarket = {};
  for (const o of offers) { const m = (byMarket[o.market] ||= { market: o.market, min: Infinity, n: 0 });
    m.min = Math.min(m.min, o.priceEUR); m.n++; }
  const ranking = Object.values(byMarket).sort((a, b) => a.min - b.min)
    .map((m) => ({ ...m, name: marketByCode(m.market).name, currency: marketByCode(m.market).currency }));
  const ref = byMarket.FR?.min;
  for (const r of ranking) r.vsFR = ref ? Math.round((r.min - ref) * 100) / 100 : null;

  return { query: { from, to, date, returnDate, fromLabel: placeLabel(from), toLabel: placeLabel(to) }, coverage, fx: { date: fx.date, source: fx.source },
    providers: providers.map((p) => ({ id: p.id, label: p.label, simulated: !!p.simulated })),
    offers, ranking, errors, skipped, cost: { calls, cacheHits } };
}
