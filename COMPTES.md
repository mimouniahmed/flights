# Comptes à créer et clés à renseigner

Tout est gratuit. Pour chaque service, vous créez un compte, vous récupérez une clé, et vous la collez dans le fichier `.env`.

## ⚠️ Règle d'or : aucune carte bancaire, nulle part

Le site contient un verrou (`src/budget.js`) qui compte chaque appel et s'arrête **avant** la limite gratuite de chaque service. Mais la vraie garantie, c'est qu'**aucun service n'ait de moyen de paiement**. Sans carte, un service refuse les requêtes au lieu de les facturer.

- Choisissez toujours l'offre **Free / BASIC / gratuite**.
- Refusez tout « essai gratuit d'une offre payante » qui demande une carte.
- **Si un service exige une carte pour l'offre gratuite, ne vous inscrivez pas.** Laissez sa clé vide : le site fonctionne sans.

## Mise en place (une seule fois)

1. Dans le dossier du projet, copiez `.env.example` et renommez la copie en `.env`.
2. Pour chaque service ci-dessous, collez la clé après le `=` de la ligne indiquée, sans espace ni guillemets.
3. Relancez le site : `npm start`.
4. Vérifiez dans le terminal les lignes « Sources date précise » et « Sources calendrier ». En bas de la page, l'encadré « Verrou budgétaire » montre le quota restant.

Le fichier `.env` contient vos clés : ne le partagez pas et ne le publiez pas.

---

## Les services, du plus utile au moins utile

### 1. Travelpayouts (calendrier « Quand partir ? », illimité)
- **Ce que ça apporte :** le calendrier des 6 mois **et** la comparaison entre pays, gratuitement et sans limite gênante. Ce sont des prix en cache : vérifiez une période avec le bouton « Vérifier ».
- **Inscription :** https://www.travelpayouts.com → « Sign up ». C'est un réseau d'affiliation : décrivez votre projet en une ligne, par exemple « comparateur de vols personnel ».
- **Ensuite :** rejoignez le programme **Aviasales** dans la liste des programmes.
- **Clé :** page « API » du programme Aviasales, à l'adresse indiquée par leur documentation : https://www.travelpayouts.com/programs/100/tools/api. Copiez le **token**.
- **Dans `.env` :** `TRAVELPAYOUTS_TOKEN=votre_token`
- **Paiement :** aucun. Ne remplissez pas les informations de versement, elles ne servent qu'à toucher des commissions.

### 2. SerpApi (prix Google Flights réels, par pays)
- **Ce que ça apporte :** le prix Google Flights vu depuis chacun des 14 pays.
- **Quota gratuit :** 250 recherches/mois. Le verrou s'arrête à 240. Une recherche « date précise » en consomme 14 (une par pays).
- **Inscription :** https://serpapi.com → « Register ». Une vérification par e-mail ou par téléphone peut être demandée. Restez sur l'offre **Free**.
- **Clé :** menu du compte → **Api Key** (normalement https://serpapi.com/manage-api-key).
- **Dans `.env` :** `SERPAPI_KEY=votre_cle`

### 3. Apify (Skyscanner et KAYAK, avec le prix de chaque vendeur)
- **Ce que ça apporte :** les prix Skyscanner (sur 4 pays) et KAYAK (sur 2 pays), avec la liste des agences et des compagnies qui vendent chaque vol. C'est la réponse à « Skyscanner est souvent moins cher ».
- **Quota gratuit :** 5 $ de crédit/mois. Le verrou s'arrête à 4 $. Chaque lancement a en plus un plafond dur côté Apify. Une recherche « date précise » consomme au maximum ~0,26 $, soit environ 15 recherches par mois.
- **Inscription :** https://console.apify.com/sign-up. Restez sur l'offre **Free**, sans ajouter de carte.
- **Clé :** Console → **Settings** → **API & Integrations** → « Personal API token » (normalement https://console.apify.com/settings/integrations).
- **Dans `.env` :** `APIFY_TOKEN=votre_token`
- **Outils utilisés** (rien à installer) : `lergassy/skyscanner-flights-scraper` et `automation-lab/kayak-flights-scraper`. Si une erreur demande d'accepter les conditions d'un de ces outils, ouvrez sa page dans la console Apify et acceptez-les, **sans le lancer depuis la console**.
- **Pays interrogés :** modifiables dans `src/config.js`. Plus de pays, c'est plus de crédit consommé.

### 4. Ignav (prix réels par pays et calendrier)
- **Ce que ça apporte :** des prix en direct par pays, et une seconde source pour le calendrier.
- **Quota gratuit :** 1 000 requêtes **une seule fois**, sans renouvellement. Le verrou s'arrête à 950. Une recherche « date précise » en consomme 3 pour Paris → Tokyo (3 pays), jusqu’à 9 avec une zone comme FR → JP. Un calendrier de 6 mois avec une durée de 10 à 15 jours en consomme environ 36.
- **Inscription :** https://ignav.com/signup (vérification par e-mail).
- **Clé :** https://ignav.com/dashboard
- **Dans `.env` :** `IGNAV_KEY=votre_cle`
- **Paiement :** n'ajoutez **jamais** de moyen de paiement. Une fois le quota épuisé, Ignav refuse (erreur 402) au lieu de facturer.

### 5. RapidAPI (FlightPowers et Air Scraper, une seule clé pour les deux)
- **Ce que ça apporte :**
  - FlightPowers : Google Flights sans choix du pays. Environ 10 à 50 requêtes/mois (les sources se contredisent). Le verrou s'arrête à 45.
  - Air Scraper : Skyscanner, environ 20 requêtes/mois. Le verrou s'arrête à 18.
  - C'est un simple appoint.
- **Inscription :** https://rapidapi.com → « Sign Up ».
- **Abonnements (offre BASIC à 0 $) :**
  - FlightPowers : https://rapidapi.com/mtnrabi/api/google-flights-live-api/pricing
  - Air Scraper : https://rapidapi.com/apiheya/api/sky-scrapper/pricing
- **⚠️ Attention :** si RapidAPI demande une carte pour l'offre BASIC, **n'abonnez pas** cette API. Mettez `FLIGHTPOWERS_ENABLED=false` ou `AIRSCRAPER_ENABLED=false` dans `.env`.
  - FlightPowers dit que son offre gratuite a un plafond dur, sans facturation au-delà.
  - Pour Air Scraper, je n'ai pas pu vérifier ce qui se passe au-delà du quota.
- **Clé :** sur la page d'une des deux API, onglet « Playground » ou « Endpoints » : c'est la valeur de l'en-tête **X-RapidAPI-Key**. C'est la même clé pour les deux API.
- **Dans `.env` :** `RAPIDAPI_KEY=votre_cle`

### 6. SearchApi (calendrier Google Flights, pour tester)
- **Ce que ça apporte :** le calendrier Google Flights, plus précis que Travelpayouts mais très limité.
- **Quota gratuit :** 100 requêtes **une seule fois**. Le verrou s'arrête à 90. Un calendrier de 6 mois en consomme environ 17, soit environ 5 calendriers au total.
- **Inscription :** https://www.searchapi.io → « Sign up ».
- **Clé :** tableau de bord après connexion (« API Key »).
- **Dans `.env` :** `SEARCHAPI_KEY=votre_cle`

---

## Récapitulatif du fichier `.env`

| Ligne dans `.env` | Service | Quota gratuit | Plafond du verrou |
|---|---|---|---|
| `TRAVELPAYOUTS_TOKEN=` | Travelpayouts | illimité (limite de débit) | 20 000 / mois |
| `SERPAPI_KEY=` | SerpApi | 250 / mois | 240 / mois |
| `APIFY_TOKEN=` | Apify | 5 $ / mois | 4 $ / mois |
| `IGNAV_KEY=` | Ignav | 1 000 au total | 950 au total |
| `RAPIDAPI_KEY=` | FlightPowers | 10 à 50 / mois | 45 / mois |
| (même clé) | Air Scraper | ~20 / mois | 18 / mois |
| `SEARCHAPI_KEY=` | SearchApi | 100 au total | 90 au total |

## Bon à savoir
- **Les compteurs du verrou** sont dans `data/usage.json`. Ne supprimez pas ce fichier : le verrou repartirait de zéro alors que les services, eux, n'ont pas oublié votre consommation. S'il est abîmé, le site bloque tous les appels par sécurité.
- **Le verrou compte par mois calendaire** (du 1er au 31), alors que certains services comptent depuis votre date d'inscription. Dans le pire des cas, un service refusera quelques requêtes en fin de cycle. Sans carte enregistrée, il ne facturera rien.
- **Une même recherche relancée dans les 6 heures** est servie par le cache, sans consommer de quota. Le cache se vide quand on relance le site.
- **Pour baisser un plafond**, ajoutez par exemple `BUDGET_APIFY=2` dans `.env`. Pour le monter, il faudrait modifier `src/budget.js`, ce qui est déconseillé : les plafonds sont réglés sous les quotas gratuits.
