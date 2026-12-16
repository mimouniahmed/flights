// Villes, aéroports et zones. Les codes de ville (PAR, TYO…) couvrent tous leurs aéroports chez la plupart des sources.
const P = (code, name, airports, extra = {}) => ({ code, name, airports, city: code, ...extra });

export const PLACES = {
  // France
  PAR: P('PAR', 'Paris', ['CDG', 'ORY'], { metro: true, sky: 'PARI', skyEntity: '27539733', also: ['BVA'] }), // Beauvais : low-cost, rattaché à Paris
  LYS: P('LYS', 'Lyon', ['LYS']),
  NCE: P('NCE', 'Nice', ['NCE']),
  MRS: P('MRS', 'Marseille', ['MRS']),
  TLS: P('TLS', 'Toulouse', ['TLS']),
  BOD: P('BOD', 'Bordeaux', ['BOD']),
  NTE: P('NTE', 'Nantes', ['NTE']),
  // Japon (les villes sans aéroport passent par celui de la grande ville voisine)
  TYO: P('TYO', 'Tokyo', ['HND', 'NRT'], { metro: true, sky: 'TYOA', skyEntity: '27542089' }),
  YOK: P('YOK', 'Yokohama (aéroports de Tokyo)', ['HND', 'NRT'], { city: 'TYO', alias: 'TYO' }),
  OSA: P('OSA', 'Osaka', ['KIX', 'ITM'], { metro: true }),
  UKY: P('UKY', 'Kyoto (aéroports d\'Osaka)', ['KIX', 'ITM'], { city: 'OSA', alias: 'OSA' }),
  UKB: P('UKB', 'Kobe', ['UKB']),
  NGO: P('NGO', 'Nagoya', ['NGO']),
  SPK: P('SPK', 'Sapporo', ['CTS']),
  FUK: P('FUK', 'Fukuoka', ['FUK']),
  OKA: P('OKA', 'Okinawa (Naha)', ['OKA']),
  HIJ: P('HIJ', 'Hiroshima', ['HIJ']),
  SDJ: P('SDJ', 'Sendai', ['SDJ']),
  KOJ: P('KOJ', 'Kagoshima', ['KOJ']),
  KMJ: P('KMJ', 'Kumamoto', ['KMJ']),
  OKJ: P('OKJ', 'Okayama', ['OKJ']),
  KIJ: P('KIJ', 'Niigata', ['KIJ']),
  NGS: P('NGS', 'Nagasaki', ['NGS']),
  KMQ: P('KMQ', 'Kanazawa (Komatsu)', ['KMQ']),
  MYJ: P('MYJ', 'Matsuyama', ['MYJ']),
  TAK: P('TAK', 'Takamatsu', ['TAK']),
};

// Zones : "FR" = toutes les villes françaises ci-dessus, "JP" = toutes les japonaises. Ordre = priorité.
export const ZONES = {
  FR: { name: 'Toute la France', members: ['PAR', 'LYS', 'NCE', 'MRS', 'TLS', 'BOD', 'NTE'] },
  JP: { name: 'Tout le Japon', members: ['TYO', 'OSA', 'NGO', 'FUK', 'SPK', 'OKA', 'HIJ', 'SDJ', 'UKB', 'KOJ', 'KMJ', 'OKJ', 'KIJ', 'NGS', 'KMQ', 'MYJ', 'TAK'] },
};

export const expand = (code) => (ZONES[code] ? ZONES[code].members.map((c) => PLACES[c])
  : [PLACES[PLACES[code]?.alias] || PLACES[code] || P(code, code, [code])]);
export const placeLabel = (code) => ZONES[code]?.name || PLACES[code]?.name || code;

// Ordre de priorité : grandes villes des deux côtés d'abord (Paris→Tokyo, Paris→Osaka, Lyon→Tokyo…).
const byRank = (a, b) => a.rank - b.rank || a.i - b.i;

// Couples de villes. `cap` = nombre maximal de couples.
export function cityPairs(from, to, cap = Infinity) {
  const out = [];
  expand(from).forEach((o, i) => expand(to).forEach((d, j) => { if (o.code !== d.code) out.push({ o, d, label: `${o.code}→${d.code}`, rank: i + j, i }); }));
  return out.sort(byRank).slice(0, cap);
}
// Couples d'aéroports (CDG→HND, CDG→NRT, ORY→HND…).
export function airportPairs(from, to, cap = Infinity) {
  const A = expand(from).flatMap((p) => p.airports), B = expand(to).flatMap((p) => p.airports);
  const out = [];
  A.forEach((a, i) => B.forEach((b, j) => { if (a !== b) out.push({ a, b, label: `${a}→${b}`, rank: i + j, i }); }));
  return out.sort(byRank).slice(0, cap);
}
// Liste d'aéroports séparés par des virgules (sources qui acceptent plusieurs aéroports en une requête).
export function airportList(code, max) {
  const all = expand(code).flatMap((p) => p.airports);
  return { list: all.slice(0, max).join(','), omitted: Math.max(0, all.length - max) };
}

// Code à envoyer selon la source.
export const metroOrAirport = (p) => (p.metro ? p.code : p.airports[0]); // Ignav, KAYAK
export const skyCode = (p) => p.sky || p.airports[0];                    // Skyscanner

// Ville d'un aéroport (CDG → PAR, KIX → OSA). Les villes "alias" (Kyoto, Yokohama) sont ignorées.
export function cityOf(code) {
  if (PLACES[code] && !PLACES[code].alias) return code;
  const p = Object.values(PLACES).find((x) => !x.alias && (x.airports.includes(code) || x.also?.includes(code)));
  return p ? p.code : null;
}
// "CDG→KIX" → { from: 'PAR', to: 'OSA' } (null si inconnu).
export function citiesOfRoute(route) {
  const [a, b] = String(route || '').split('→');
  const from = cityOf(a), to = cityOf(b);
  return from && to ? { from, to } : null;
}
