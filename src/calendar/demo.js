// CALENDRIER SIMULÉ : saisonnalité plausible Paris-Tokyo, prix fictifs. Pour développer sans clé API.
import { createHash } from 'node:crypto';
import { getRates } from '../fx.js';
import { addDays, daysBetween, todayUTC } from '../util.js';

const rnd = (s) => parseInt(createHash('sha1').update(s).digest('hex').slice(0, 8), 16) / 0xffffffff;
const md = (iso) => +iso.slice(5, 7) * 100 + +iso.slice(8, 10); // 0325 => 325

function season(iso) {
  const d = md(iso);
  if (d >= 1218 || d <= 105) return 1.35;          // fêtes
  if (d >= 320 && d <= 415) return 1.3;            // sakura
  if (d >= 426 && d <= 506) return 1.4;            // Golden Week
  if (d >= 710 && d <= 831) return 1.3;            // été
  if (d >= 108 && d <= 228) return 0.8;            // creux hiver
  if ((d >= 601 && d <= 630) || (d >= 1101 && d <= 1215)) return 0.9;
  return 1;
}

export default {
  id: 'demo', label: 'Calendrier démo (simulé)', simulated: true, free: true, marketAware: true,
  enabled: () => true,
  estimate: () => 0,
  routes: (q) => ({ searched: [`${q.from}→${q.to}`], omitted: [] }),
  async scan({ start: outStart, end: outEnd, minDays, maxDays, market }) {
    const retStart = addDays(outStart, minDays), retEnd = addDays(outEnd, maxDays);
    const { rates } = await getRates();
    const bias = 0.87 + rnd('mkt' + market.code) * 0.28;
    const lead0 = todayUTC();
    const out = [];
    for (let dep = outStart; dep <= outEnd; dep = addDays(dep, 1)) {
      const wd = new Date(dep).getUTCDay();
      const wdF = wd === 2 || wd === 3 ? 0.93 : wd === 5 || wd === 0 ? 1.07 : 1;
      const lead = daysBetween(lead0, dep) < 21 ? 1.2 : 1;
      const r0 = addDays(dep, minDays) > retStart ? addDays(dep, minDays) : retStart;
      const r1 = addDays(dep, maxDays) < retEnd ? addDays(dep, maxDays) : retEnd;
      for (let ret = r0; ret <= r1; ret = addDays(ret, 1)) {
        const stay = daysBetween(dep, ret);
        const stayF = stay < 7 ? 1.1 : 1;
        const noise = 0.92 + rnd(dep + ret + market.code) * 0.16;
        const eur = 760 * Math.max(season(dep), season(ret) * 0.9) * wdF * lead * stayF * noise * bias;
        out.push({ departure: dep, return: ret, price: Math.round(eur * (rates[market.currency] || 1)), currency: market.currency });
      }
    }
    return out;
  },
};
