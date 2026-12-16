// Sources payantes à l'usage (Apify, RapidAPI) : on ne les interroge que sur quelques pays par recherche,
// pour faire durer le crédit gratuit. Modifiez ces listes à votre guise (la France d'abord).
export const PROVIDER_MARKETS = {
  'apify-skyscanner': ['FR', 'JP', 'US', 'IN'],
  'apify-kayak': ['FR', 'JP'],
  airscraper: ['FR'],
};
// Durée de cache des réponses (évite de repayer la même recherche).
export const CACHE_MS = 6 * 3600e3;
