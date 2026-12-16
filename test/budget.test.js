import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { reserve, canAfford, limitOf, status, LIMITS, _setFile, PAID_SPENDING_ALLOWED, BudgetError } from '../src/budget.js';

let file;
beforeEach(() => { file = join(mkdtempSync(join(tmpdir(), 'budget-')), 'usage.json'); _setFile(file); for (const k of Object.keys(process.env)) if (k.startsWith('BUDGET_')) delete process.env[k]; });

test('aucune dépense payante autorisée', () => assert.equal(PAID_SPENDING_ALLOWED, false));

test('chaque plafond est strictement sous le quota gratuit connu', () => {
  const free = { serpapi: 250, flightpowers: 50, airscraper: 20, apify: 5, ignav: 1000, searchapi: 100 };
  for (const [k, q] of Object.entries(free)) assert.ok(LIMITS[k].limit < q, k);
});

test('bloque exactement au plafond', () => {
  for (let i = 0; i < limitOf('airscraper'); i++) reserve('airscraper');
  assert.equal(canAfford('airscraper'), false);
  assert.throws(() => reserve('airscraper'), BudgetError);
});

test('le .env peut baisser un plafond mais jamais le monter', () => {
  process.env.BUDGET_SERPAPI = '5';
  assert.equal(limitOf('serpapi'), 5);
  process.env.BUDGET_SERPAPI = '100000';
  assert.equal(limitOf('serpapi'), LIMITS.serpapi.limit);
});

test('Apify : budget en dollars, une réservation trop grosse est refusée', () => {
  reserve('apify', 3.9);
  assert.throws(() => reserve('apify', 0.2), BudgetError);
  reserve('apify', 0.1);
  assert.equal(status().find((s) => s.key === 'apify').remaining, 0);
});

test('compteur persistant sur disque', async () => {
  reserve('searchapi'); reserve('searchapi');
  const again = await import('../src/budget.js?x=' + Date.now());
  again._setFile(file);
  assert.equal(again.status().find((s) => s.key === 'searchapi').used, 2);
});

test('fichier de compteur corrompu : tout est bloqué', () => {
  writeFileSync(file, '{corrompu');
  assert.throws(() => reserve('serpapi'), BudgetError);
});

test('source inconnue refusée', () => assert.throws(() => reserve('inconnue'), BudgetError));
