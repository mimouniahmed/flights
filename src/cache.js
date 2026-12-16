import { CACHE_MS } from './config.js';
const store = new Map();
// Renvoie la valeur en cache si elle a moins de CACHE_MS, sinon appelle fn() et la mémorise.
export async function cached(key, fn) {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return { value: hit.value, cached: true };
  const value = await fn();
  store.set(key, { at: Date.now(), value });
  return { value, cached: false };
}
