export const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const todayUTC = () => new Date().toISOString().slice(0, 10);

// Exécute des tâches async avec au plus `limit` en parallèle.
export async function pool(items, limit, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  }));
  return out;
}

// Découpe [start, end] en tranches d'au plus `size` jours.
export function chunks(start, end, size) {
  const out = [];
  for (let s = start; s <= end; s = addDays(s, size)) {
    const e = addDays(s, size - 1);
    out.push({ start: s, end: e < end ? e : end });
  }
  return out;
}
// Liste des mois (YYYY-MM) couverts par [start, end].
export function monthsBetween(start, end) {
  const out = [];
  for (let m = start.slice(0, 7); m <= end.slice(0, 7); ) {
    out.push(m);
    const [y, mo] = m.split('-').map(Number);
    m = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`;
  }
  return out;
}
export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
