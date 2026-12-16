// Recherche sans date : "quand partir le moins cher dans les N prochains mois, pour un séjour de X à Y jours".
// 1) balayage complet sur le marché de référence (France) avec la première source de calendrier disponible ;
// 2) si cette source est gratuite et illimitée, comparaison des meilleures périodes sur les autres pays.
//    Sinon, l'utilisateur vérifie une période précise (bouton "Vérifier") avec les sources "date précise".
import { CALENDAR_SOURCES, demoCalendar } from './calendar/index.js';
import { MARKETS, marketByCode } from './markets.js';
import { getRates, toEUR } from './fx.js';
import { canAfford, limitOf, usedOf } from './budget.js';
import { cached } from './cache.js';
import { addDays, daysBetween, todayUTC, pool } from './util.js';
import { citiesOfRoute, placeLabel } from './places.js';

export function listCalendarSources() {
  const real = CALENDAR_SOURCES.filter((s) => s.enabled());
  return (real.length ? real : [demoCalendar]).map((s) => ({ id: s.id, label: s.label, free: !!s.free, simulated: !!s.simulated }));
}

function pickSource(wanted, q) {
  const real = CALENDAR_SOURCES.filter((s) => s.enabled());
  if (!real.length) return demoCalendar;
  const candidates = wanted && wanted !== 'auto' ? real.filter((s) => s.id === wanted) : real;
  if (!candidates.length) throw new Error(`Source de calendrier « ${wanted} » non configurée.`);
  const ok = candidates.find((s) => canAfford(s.budgetKey, s.estimate(q)));
  if (ok) return ok;
  const detail = candidates.map((s) => `${s.label} : ${s.estimate(q)} requêtes nécessaires, ${Math.max(0, limitOf(s.budgetKey) - usedOf(s.budgetKey))} restantes`).join(' ; ');
  throw new Error(`Quota gratuit insuffisant pour cette recherche (${detail}). Réduisez la période ou l'écart de durée.`);
}

export async function flexSearch({ from, to, minDays, maxDays, months = 6, markets, ref = 'FR', source: wanted = 'auto' }) {
  if (!(minDays >= 1 && maxDays >= minDays && maxDays <= 60 && maxDays - minDays <= 30)) throw new Error('durée invalide (1-60 j, écart ≤ 30 j)');
  months = Math.min(Math.max(1, months), 9);
  const fx = await getRates();
  const start = addDays(todayUTC(), 1);
  const end = addDays(start, Math.round(months * 30.4) - 1);
  const refM = marketByCode(ref);
  const others = (markets?.length ? markets.map(marketByCode).filter(Boolean) : MARKETS).filter((m) => m.code !== ref);
  const src = pickSource(wanted, { from, to, start, end, minDays, maxDays });
  const errors = [];
  let calls = 0, cacheHits = 0;

  const scan = async (market, s, e, lo, hi) => {
    try {
      const { value, cached: hit } = await cached(JSON.stringify(['cal', src.id, from, to, s, e, lo, hi, market.code]),
        () => src.scan({ from, to, start: s, end: e, minDays: lo, maxDays: hi, market }));
      hit ? cacheHits++ : calls++;
      return value.map((r) => ({ ...r, days: daysBetween(r.departure, r.return), priceEUR: toEUR(r.price, r.currency, fx.rates) }))
        .filter((r) => r.days >= lo && r.days <= hi && r.departure >= s && r.departure <= e && r.priceEUR != null);
    } catch (err) {
      errors.push({ market: market.code, budget: err.name === 'BudgetError', error: String(err.message || err) });
      return [];
    }
  };

  // 1) Balayage complet, marché de référence.
  const refRows = await scan(refM, start, end, minDays, maxDays);
  const byDep = new Map();
  for (const r of refRows) { const cur = byDep.get(r.departure); if (!cur || r.priceEUR < cur.priceEUR) byDep.set(r.departure, r); }
  const heatmap = [...byDep.values()].sort((a, b) => a.departure.localeCompare(b.departure))
    .map(({ departure, return: ret, days, priceEUR, route }) => ({ departure, return: ret, days, priceEUR, route: route || null }));

  // Meilleures périodes : une par semaine de départ.
  const top = []; const weeks = new Set();
  for (const r of [...refRows].sort((a, b) => a.priceEUR - b.priceEUR)) {
    const wk = Math.floor(daysBetween(start, r.departure) / 7);
    if (weeks.has(wk)) continue; weeks.add(wk);
    top.push({ departure: r.departure, return: r.return, days: r.days, url: r.url || null, route: r.route || null, seller: r.seller || null,
      verify: citiesOfRoute(r.route) || { from, to }, prices: { [ref]: r.priceEUR } });
    if (top.length === 10) break;
  }

  // 2) Comparaison multi-pays des 3 meilleures périodes, seulement avec une source gratuite et illimitée.
  let compared = 0;
  if (src.free && src.marketAware) {
    const jobs = others.flatMap((m) => top.slice(0, 3).map((t) => ({ m, t })));
    await pool(jobs, 4, async ({ m, t }) => {
      const rows = await scan(m, t.departure, t.departure, t.days, t.days);
      const hit = rows.filter((r) => r.return === t.return && (!t.route || r.route === t.route)).sort((a, b) => a.priceEUR - b.priceEUR)[0];
      if (hit) t.prices[m.code] = hit.priceEUR;
    });
    compared = 3;
  }
  for (const t of top) {
    const [market, priceEUR] = Object.entries(t.prices).sort((a, b) => a[1] - b[1])[0];
    t.best = { market, priceEUR, name: marketByCode(market).name };
  }

  return { query: { from, to, fromLabel: placeLabel(from), toLabel: placeLabel(to), minDays, maxDays, months, start, end, ref },
    coverage: src.routes ? src.routes({ from, to }) : null,
    source: { id: src.id, label: src.label, simulated: !!src.simulated, free: !!src.free },
    fx: { date: fx.date, source: fx.source }, heatmap, top, compared,
    marketsChecked: src.free && src.marketAware ? [ref, ...others.map((m) => m.code)] : [ref],
    cost: { calls, cacheHits }, errors };
}
