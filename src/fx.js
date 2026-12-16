// Conversion vers EUR via les taux de la BCE (Frankfurter). Cache 6 h, repli statique approximatif.
const FALLBACK = { EUR: 1, JPY: 163, USD: 1.05, GBP: 0.84, INR: 89, BRL: 6.3, TRY: 36, MXN: 21.5,
  AUD: 1.65, ZAR: 19, THB: 36, KRW: 1500, PLN: 4.3, CAD: 1.5 };
let cache = null;

export async function getRates() {
  if (cache && Date.now() - cache.at < 6 * 3600e3) return cache;
  try {
    const r = await fetch('https://api.frankfurter.dev/v1/latest?base=EUR', { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    cache = { at: Date.now(), date: j.date, rates: { EUR: 1, ...j.rates }, source: 'BCE (frankfurter.dev)' };
  } catch {
    cache = { at: Date.now() - 5 * 3600e3, date: null, rates: FALLBACK, source: 'repli statique (approximatif)' };
  }
  return cache;
}

export const toEUR = (amount, currency, rates) =>
  rates[currency] ? Math.round((amount / rates[currency]) * 100) / 100 : null;
