import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

try { process.loadEnvFile?.('.env'); } catch {}
// Imports après le chargement du .env.
const { aggregate } = await import('./src/aggregate.js');
const { flexSearch, listCalendarSources } = await import('./src/flex.js');
const { activeProviders } = await import('./src/providers/index.js');
const { MARKETS } = await import('./src/markets.js');
const { PLACES, ZONES } = await import('./src/places.js');
const { status: budgetStatus, PAID_SPENDING_ALLOWED } = await import('./src/budget.js');

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
const code3 = (v, d) => (/^[A-Za-z]{2,3}$/.test(v || '') ? v.toUpperCase() : d); // ville (PAR), aéroport (CDG) ou zone (FR, JP)
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const q = url.searchParams;
  try {
    if (url.pathname === '/api/markets') return json(res, 200, MARKETS);
    if (url.pathname === '/api/places') return json(res, 200, [
      ...Object.entries(ZONES).map(([code, z]) => ({ code, name: z.name })),
      ...Object.values(PLACES).map((p) => ({ code: p.code, name: `${p.name} (${p.airports.join(', ')})` })),
    ]);
    if (url.pathname === '/api/status') return json(res, 200, {
      paidSpendingAllowed: PAID_SPENDING_ALLOWED, budget: budgetStatus(),
      providers: activeProviders().map((p) => ({ id: p.id, label: p.label, simulated: !!p.simulated })),
      calendarSources: listCalendarSources(),
    });
    if (url.pathname === '/api/search') {
      if (!isDate(q.get('date'))) return json(res, 400, { error: 'date invalide (AAAA-MM-JJ)' });
      if (q.get('return') && !isDate(q.get('return'))) return json(res, 400, { error: 'date de retour invalide' });
      return json(res, 200, await aggregate({ from: code3(q.get('from'), 'PAR'), to: code3(q.get('to'), 'TYO'),
        date: q.get('date'), returnDate: q.get('return') || undefined, markets: q.get('markets')?.split(',').filter(Boolean) }));
    }
    if (url.pathname === '/api/flex') {
      return json(res, 200, await flexSearch({ from: code3(q.get('from'), 'PAR'), to: code3(q.get('to'), 'TYO'),
        minDays: +q.get('min') || 10, maxDays: +q.get('max') || 15, months: +q.get('months') || 6,
        source: q.get('source') || 'auto', markets: q.get('markets')?.split(',').filter(Boolean) }));
    }
  } catch (e) { return json(res, 400, { error: String(e.message || e) }); }

  const p = normalize(url.pathname === '/' ? '/index.html' : url.pathname);
  try {
    const data = await readFile(join(root, p));
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(data);
  } catch { res.writeHead(404); res.end('Not found'); }
});

// Écoute en local uniquement : le site n'est pas exposé au réseau (les clés API restent privées).
const port = process.env.PORT || 3000;
server.listen(port, '127.0.0.1', () => {
  console.log(`http://localhost:${port}`);
  const active = activeProviders();
  console.log('Sources date précise :', active.map((p) => p.label).join(', '));
  console.log('Sources calendrier   :', listCalendarSources().map((s) => s.label).join(', '));
  console.log('Verrou budgétaire    : aucune dépense autorisée. Restant :',
    budgetStatus().map((b) => `${b.label} ${b.remaining}${b.unit === 'usd' ? '$' : ''}`).join(' · '));
});
