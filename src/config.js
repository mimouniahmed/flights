// Sources payantes à l'usage ou à quota serré : on ne les interroge que sur quelques pays par recherche,
// pour faire durer le crédit gratuit. Modifiez ces listes à votre guise (la France d'abord).
export const PROVIDER_MARKETS = {
  'apify-skyscanner': ['FR', 'JP', 'US', 'IN'],
  'apify-kayak': ['FR', 'JP'],
  airscraper: ['FR'],
  ignav: ['FR', 'JP', 'US'],
};

// Nombre maximal de trajets (couples de villes ou d'aéroports) par recherche et par source.
// Paris → Tokyo = 1 couple de villes, 4 couples d'aéroports. "FR" → "JP" = 42 couples de villes.
export const ROUTE_LIMITS = {
  serpapiAirports: 7,     // aéroports max de chaque côté, 1 seule requête
  searchapiAirports: 10,  // idem, calendrier
  ignav: 3,               // couples de villes, 1 requête chacun (× pays)
  'apify-skyscanner': 3,  // couples de villes, ~0,03 $ chacun (× pays)
  'apify-kayak': 4,       // couples de villes, dans un seul lancement par pays
  flightpowers: 4,        // couples d'aéroports, 1 requête chacun (CDG/ORY × HND/NRT)
  airscraper: 1,          // seul Paris → Tokyo est connu de cette source
  calTravelpayouts: 12,   // calendrier, gratuit
  calIgnav: 1,            // calendrier : ~36 requêtes par couple, on reste sur le principal
  calFlightpowers: 1,     // calendrier : ~18 requêtes par couple
};

// Durée de cache des réponses (évite de repayer la même recherche).
export const CACHE_MS = 6 * 3600e3;
