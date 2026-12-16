import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocks } from '../src/calendar/searchapi.js';
import { chunks, monthsBetween } from '../src/util.js';
import tp from '../src/calendar/travelpayouts.js';

test('SearchApi : chaque bloc tient dans 200 cases', () => {
  for (const [lo, hi] of [[10, 15], [7, 7], [5, 35]]) for (const b of blocks('2027-01-01', '2027-06-30', lo, hi)) {
    const n = (Date.parse(b.outEnd) - Date.parse(b.outStart)) / 864e5 + 1;
    const m = (Date.parse(b.retEnd) - Date.parse(b.retStart)) / 864e5 + 1;
    assert.ok(n * m <= 200, `${lo}-${hi}: ${n}x${m}`);
  }
});
test('découpage en tranches', () => {
  assert.deepEqual(chunks('2027-01-01', '2027-03-01', 31).map((c) => c.start), ['2027-01-01', '2027-02-01']);
  assert.deepEqual(monthsBetween('2026-11-20', '2027-02-01'), ['2026-11', '2026-12', '2027-01', '2027-02']);
});
test('Travelpayouts : nombre de requêtes raisonnable pour 6 mois', () => {
  const n = tp.estimate({ from: 'PAR', to: 'TYO', start: '2027-01-01', end: '2027-06-30', maxDays: 15 });
  assert.ok(n >= 6 && n <= 18, String(n));
});
