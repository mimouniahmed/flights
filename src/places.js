// Codes d'aéroports/villes selon chaque source. Ajouter ici les nouvelles villes.
export const PLACES = {
  PAR: { airports: 'CDG,ORY', main: 'CDG', sky: 'PARI', skyEntity: '27539733' },
  TYO: { airports: 'HND,NRT', main: 'HND', sky: 'TYOA', skyEntity: '27542089' },
};
export const place = (code) => PLACES[code] || { airports: code, main: code, sky: code, skyEntity: null };
