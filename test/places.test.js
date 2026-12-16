import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expand, cityPairs, airportPairs, airportList, citiesOfRoute, PLACES, ZONES } from '../src/places.js';

test('Paris et Tokyo couvrent Orly et Narita', () => {
  assert.deepEqual(airportPairs('PAR', 'TYO').map((p) => p.label), ['CDG→HND', 'CDG→NRT', 'ORY→HND', 'ORY→NRT']);
});
test('Kyoto et Yokohama passent par Osaka et Tokyo', () => {
  assert.deepEqual(expand('UKY').map((p) => p.code), ['OSA']);
  assert.deepEqual(expand('YOK').map((p) => p.code), ['TYO']);
  assert.deepEqual(PLACES.OSA.airports, ['KIX', 'ITM']);
});
test('zones : Paris → Tokyo en premier, limites respectées', () => {
  assert.equal(cityPairs('FR', 'JP')[0].label, 'PAR→TYO');
  assert.equal(cityPairs('FR', 'JP', 3).length, 3);
  assert.equal(cityPairs('FR', 'JP').length, ZONES.FR.members.length * ZONES.JP.members.length);
  assert.equal(airportList('JP', 7).list.split(',').length, 7);
});
test('toutes les villes des zones existent', () => {
  for (const z of Object.values(ZONES)) for (const c of z.members) assert.ok(PLACES[c], c);
});
test('trajet aéroports → villes (pour « Vérifier »)', () => {
  assert.deepEqual(citiesOfRoute('ORY→KIX'), { from: 'PAR', to: 'OSA' });
  assert.equal(citiesOfRoute('XXX→HND'), null);
});
test('Beauvais rattaché à Paris', () => assert.deepEqual(citiesOfRoute('BVA→HND'), { from: 'PAR', to: 'TYO' }));
