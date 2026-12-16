// fetch JSON avec délai maximal et message d'erreur lisible.
export async function fetchJSON(url, { timeout = 30000, ...opts } = {}) {
  const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(timeout) });
  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status} ${text.slice(0, 160).replace(/\s+/g, ' ')}`);
  try { return JSON.parse(text); } catch { throw new Error('Réponse non JSON : ' + text.slice(0, 120)); }
}
export const postJSON = (url, body, { headers = {}, ...o } = {}) =>
  fetchJSON(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), ...o });
