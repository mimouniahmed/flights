// Marchés = pays depuis lesquels on "regarde" les prix (équivalent d'un navigateur localisé).
export const MARKETS = [
  { code: 'FR', name: 'France', currency: 'EUR', hl: 'fr' },
  { code: 'JP', name: 'Japon', currency: 'JPY', hl: 'ja' },
  { code: 'US', name: 'États-Unis', currency: 'USD', hl: 'en' },
  { code: 'GB', name: 'Royaume-Uni', currency: 'GBP', hl: 'en' },
  { code: 'IN', name: 'Inde', currency: 'INR', hl: 'en' },
  { code: 'BR', name: 'Brésil', currency: 'BRL', hl: 'pt' },
  { code: 'TR', name: 'Turquie', currency: 'TRY', hl: 'tr' },
  { code: 'MX', name: 'Mexique', currency: 'MXN', hl: 'es' },
  { code: 'AU', name: 'Australie', currency: 'AUD', hl: 'en' },
  { code: 'ZA', name: 'Afrique du Sud', currency: 'ZAR', hl: 'en' },
  { code: 'TH', name: 'Thaïlande', currency: 'THB', hl: 'th' },
  { code: 'KR', name: 'Corée du Sud', currency: 'KRW', hl: 'ko' },
  { code: 'PL', name: 'Pologne', currency: 'PLN', hl: 'pl' },
  { code: 'CA', name: 'Canada', currency: 'CAD', hl: 'en' },
];
export const marketByCode = (c) => MARKETS.find((m) => m.code === c);
