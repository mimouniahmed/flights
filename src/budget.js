// ─────────────────────────────────────────────────────────────────────────────
// VERROU BUDGÉTAIRE : ce projet ne doit jamais coûter d'argent.
//
// 1. Chaque appel à une API externe passe par reserve() AVANT d'être envoyé.
// 2. Les plafonds ci-dessous sont codés en dur, nettement sous les quotas gratuits.
//    Le fichier .env peut seulement les BAISSER (BUDGET_SERPAPI=100…), jamais les monter.
// 3. Le compteur est enregistré sur disque (data/usage.json) avant chaque appel,
//    et un appel compte même s'il échoue : le compteur surestime toujours.
// 4. Apify : chaque lancement reçoit en plus un plafond de dépense dur
//    (maxTotalChargeUsd), et c'est ce plafond, pas le coût réel, qui est compté.
// La seconde moitié du verrou est hors du code : n'enregistrer AUCUNE carte bancaire
// sur ces services (voir COMPTES.md). Sans carte, ils refusent au lieu de facturer.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

export const PAID_SPENDING_ALLOWED = false; // ne pas modifier : aucune option payante n'est codée.

export const LIMITS = Object.freeze({
  travelpayouts: { label: 'Travelpayouts', period: 'month', unit: 'req', limit: 20000, free: 'gratuit, sans quota (limite de débit)' },
  serpapi:       { label: 'SerpApi', period: 'month', unit: 'req', limit: 240, free: '250 recherches/mois' },
  flightpowers:  { label: 'FlightPowers', period: 'month', unit: 'req', limit: 45, free: '50 requêtes/mois (10 selon une source)' },
  airscraper:    { label: 'Air Scraper', period: 'month', unit: 'req', limit: 18, free: '20 requêtes/mois' },
  apify:         { label: 'Apify', period: 'month', unit: 'usd', limit: 4.0, free: '5 $ de crédit/mois' },
  ignav:         { label: 'Ignav', period: 'lifetime', unit: 'req', limit: 950, free: '1 000 requêtes, une seule fois' },
  searchapi:     { label: 'SearchApi', period: 'lifetime', unit: 'req', limit: 90, free: '100 requêtes, une seule fois' },
});

export class BudgetError extends Error {
  constructor(key, msg) { super(msg); this.name = 'BudgetError'; this.key = key; }
}

let FILE = process.env.USAGE_FILE || fileURLToPath(new URL('../data/usage.json', import.meta.url));
export const _setFile = (f) => { FILE = f; };

const monthKey = () => new Date().toISOString().slice(0, 7);
const bucket = (key) => (LIMITS[key].period === 'month' ? monthKey() : 'lifetime');

function load() {
  try { return JSON.parse(readFileSync(FILE, 'utf8')); } catch (e) {
    if (e.code === 'ENOENT') return {};
    // Fichier illisible : on bloque tout plutôt que de repartir de zéro.
    throw new BudgetError('*', 'data/usage.json illisible : appels payants bloqués par sécurité.');
  }
}
function save(state) {
  mkdirSync(dirname(FILE), { recursive: true });
  writeFileSync(FILE + '.tmp', JSON.stringify(state, null, 2));
  renameSync(FILE + '.tmp', FILE);
}

export function limitOf(key) {
  const def = LIMITS[key];
  if (!def) throw new BudgetError(key, `Source inconnue du verrou : ${key}`);
  const env = Number(process.env['BUDGET_' + key.toUpperCase()]);
  return Number.isFinite(env) && env >= 0 ? Math.min(env, def.limit) : def.limit;
}

export function usedOf(key, state = load()) { return state[bucket(key)]?.[key] || 0; }

export function canAfford(key, amount = 1) {
  limitOf(key);
  return usedOf(key) + amount <= limitOf(key) + 1e-9;
}

// Réserve `amount` (requêtes ou dollars) ; lève BudgetError si le plafond serait dépassé.
export function reserve(key, amount = 1) {
  if (!(amount > 0)) throw new BudgetError(key, 'Montant de réservation invalide');
  const state = load();
  const limit = limitOf(key), used = usedOf(key, state);
  if (used + amount > limit + 1e-9) {
    const u = LIMITS[key].unit === 'usd' ? '$' : ' requêtes';
    throw new BudgetError(key, `${LIMITS[key].label} : plafond gratuit atteint (${round(used)}/${limit}${u}${LIMITS[key].period === 'month' ? ' ce mois-ci' : ''}).`);
  }
  const b = bucket(key);
  state[b] = { ...state[b], [key]: round(used + amount) };
  save(state);
  return { used: state[b][key], limit };
}

const round = (x) => Math.round(x * 10000) / 10000;

export function status() {
  const state = load();
  return Object.entries(LIMITS).map(([key, d]) => {
    const limit = limitOf(key), used = usedOf(key, state);
    return { key, label: d.label, unit: d.unit, period: d.period, used, limit, remaining: round(Math.max(0, limit - used)), free: d.free };
  });
}
