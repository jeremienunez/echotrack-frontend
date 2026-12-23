import {
  calculateEmissions, countThisMonth, emissionsByMonth, formatDuration, formatTotal, monthlyChange, sortByMostRecent, toPeaks, totalEmissions
} from './journeys';

const NOW = new Date(2026, 0, 15, 12);

// Dates sans fuseau : elles sont lues à l'heure locale, comme les mois affichés.
const journeys = [
  { id: 'a', startTime: '2026-01-01T00:00:00', emissionsCo2: 3 },
  { id: 'b', startTime: '2026-01-10T08:00:00', emissionsCo2: 3 },
  { id: 'c', startTime: '2025-12-31T23:59:00', emissionsCo2: 8 },
  { id: 'd', startTime: '2025-01-20T08:00:00', emissionsCo2: 100 },
];

test.each([
  ['DRIVING', 18.5],
  ['PLANE', 25],
  ['TRAIN', 8.9],
  ['WALKING', 0],
  ['BICYCLING', 0],
])('100 km en %s émettent %s kg', (mode, expected) => {
  expect(calculateEmissions(100, mode)).toBe(expected);
});

test('ne compte que les trajets du mois de la même année', () => {
  expect(countThisMonth(journeys, NOW)).toBe(2);
});

test('compare janvier à décembre de l\'année précédente', () => {
  expect(monthlyChange(journeys, NOW)).toBe(-25);
});

test('ne compare rien quand le mois précédent est vide', () => {
  expect(monthlyChange([journeys[0]], NOW)).toBeNull();
});

test('regroupe les émissions des six derniers mois, mois vides compris', () => {
  const months = emissionsByMonth(journeys, NOW);
  expect(months.map(({ emissions }) => emissions)).toEqual([0, 0, 0, 0, 8, 6]);
  expect(months[0].month).toMatch(/^août/);
  expect(months[5].month).toMatch(/^janv/);
});

test('un total garde ses décimales seulement sous 100 kg', () => {
  expect(formatTotal(5.55)).toBe('5,55');
  expect(formatTotal(476.89)).toBe('477');
});

test('additionne sans erreur d\'arrondi', () => {
  expect(totalEmissions([{ emissionsCo2: 0.1 }, { emissionsCo2: 0.2 }])).toBe(0.3);
  expect(totalEmissions([])).toBe(0);
});

test('trie du plus récent au plus ancien sans modifier la liste', () => {
  const source = [...journeys].reverse();
  expect(sortByMostRecent(source).map(({ id }) => id)).toEqual(['b', 'a', 'c', 'd']);
  expect(source[0].id).toBe('d');
});

test.each([[45, '45 min'], [60, '1 h 00'], [125, '2 h 05']])('%s minutes s\'affichent « %s »', (minutes, expected) => {
  expect(formatDuration(minutes)).toBe(expected);
});

test('un trajet devient un pic à sa date, un trajet sans CO₂ n\'en fait pas', () => {
  const peaks = toPeaks([
    { startTime: '2026-12-01T12:00:00', emissionsCo2: 4 }, { startTime: '2026-12-31T12:00:00', emissionsCo2: 9 }, { startTime: '2026-12-10T12:00:00', emissionsCo2: 0 },
  ]);
  expect(peaks).toEqual([{ place: 0, kilos: 4, name: 'le 1er' }, { place: 1, kilos: 9, name: 'le 31' }]);
});
