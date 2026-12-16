# Comparateur de vols multi-pays

Le prix d'un même billet d'avion change selon le pays depuis lequel on le cherche et selon le site qui le vend. Ce projet rassemble les prix de plusieurs sources, compare ce même vol vu depuis 14 pays, et affiche tout en euros.

Premier trajet étudié : **Paris → Tokyo**.

> Projet personnel en cours de développement.

## Fonctions

- **Quand partir ?** On donne seulement une durée de séjour, par exemple de 10 à 15 jours. Le site affiche alors un calendrier des prix sur les 3, 6 ou 9 prochains mois et les meilleures périodes, comparées d'un pays à l'autre.
- **Date précise :** les offres de plusieurs sources (Google Flights, Skyscanner, KAYAK et les agences qu'ils listent…), vues depuis plusieurs pays et triées par prix en euros.
- **Conversion en euros** avec les taux du jour de la Banque centrale européenne.
- **Verrou budgétaire :** le projet n'utilise que les offres gratuites de ses sources de données. Chaque appel est compté et refusé avant la limite gratuite (voir `src/budget.js`).

## Sources de données

Aviasales (via Travelpayouts), Google Flights (via SerpApi, SearchApi et FlightPowers), Skyscanner et KAYAK (via Apify et RapidAPI), Ignav. Les taux de change viennent de frankfurter.dev.

## Lancer le projet

Il faut Node.js 20 ou plus récent. Le projet n'a aucune dépendance à installer.

```bash
cp .env.example .env   # puis renseigner les clés, voir COMPTES.md
npm start              # http://localhost:3000
npm test
```

Sans aucune clé, le site tourne en mode démo, avec des prix fictifs clairement signalés.
