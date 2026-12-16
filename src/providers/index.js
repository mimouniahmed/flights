// Sources "date précise". Pour en ajouter une : un fichier exportant
// { id, label, budgetKey, markets: 'all'|'single'|'list', enabled(), supports?(q), search(q) }.
import serpapi from './serpapi.js';
import ignav from './ignav.js';
import flightpowers from './flightpowers.js';
import airscraper from './airscraper.js';
import skyscanner from './apify-skyscanner.js';
import kayak from './apify-kayak.js';
import demo from './demo.js';

export const REAL_PROVIDERS = [serpapi, skyscanner, kayak, ignav, flightpowers, airscraper];
// La démo n'est utilisée que si aucune vraie source n'est configurée : jamais de prix fictifs mêlés aux vrais.
export const activeProviders = () => {
  const real = REAL_PROVIDERS.filter((p) => p.enabled());
  return real.length ? real : [demo];
};
