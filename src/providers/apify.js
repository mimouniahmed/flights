// Lancement synchrone d'un outil Apify avec plafond de dépense dur (maxTotalChargeUsd).
// Le plafond est réservé dans le verrou budgétaire AVANT le lancement.
import { reserve } from '../budget.js';
import { postJSON } from '../http.js';

export async function runActor(actor, input, maxUsd, timeoutSec = 180) {
  reserve('apify', maxUsd);
  const u = new URL(`https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items`);
  u.search = new URLSearchParams({ maxTotalChargeUsd: String(maxUsd), timeout: String(timeoutSec), clean: '1', format: 'json' });
  const items = await postJSON(u, input, { headers: { authorization: 'Bearer ' + process.env.APIFY_TOKEN }, timeout: (timeoutSec + 30) * 1000 });
  return Array.isArray(items) ? items : [];
}
