import { parseTripPhrase } from './tripPhrase';

// Mercredi 23 décembre 2026, 11 h.
const NOW = new Date(2026, 11, 23, 11);
const read = (phrase) => parseTripPhrase(phrase, NOW);

test('remplit tout le trajet à partir d\'une phrase', () => {
  expect(read('Nice Lyon 470 km en train hier à 8h, 4h30')).toEqual({
    origin: 'Nice',
    destination: 'Lyon',
    distance: '470',
    duration: '270',
    startTime: '2026-12-22T08:00',
    travelMode: 'TRAIN',
    hasTravelMode: true,
  });
});

test.each([
  ['de Nice à Aix-en-Provence', 'Nice', 'Aix-en-Provence'],
  ['Nice → Cannes, 33 km', 'Nice', 'Cannes'],
  ['Nice - Monaco 21 km', 'Nice', 'Monaco'],
  ['depuis Saint Raphaël vers Le Muy 25 km', 'Saint Raphaël', 'Le Muy'],
  ['hier de Nice à Antibes à vélo', 'Nice', 'Antibes'],
  ['12 km Nice Villefranche à pied', 'Nice', 'Villefranche'],
])('« %s » va de %s à %s', (phrase, origin, destination) => {
  expect(read(phrase)).toMatchObject({ origin, destination });
});

test('ne devine pas des lieux ambigus', () => {
  expect(read('Saint Raphaël Nice 66 km')).toMatchObject({ origin: '', destination: '', distance: '66' });
  expect(read('')).toMatchObject({ origin: '', destination: '', distance: '', duration: '', startTime: '' });
});

test.each([
  ['à vélo', 'BICYCLING'], ['en avion', 'PLANE'], ['en TGV', 'TRAIN'], ['en bus', 'TRANSIT'],
  ['à pied', 'WALKING'], ['en voiture', 'DRIVING'],
])('« Nice Lyon %s » est compris', (words, travelMode) => {
  expect(read(`Nice Lyon ${words}`)).toMatchObject({ travelMode, hasTravelMode: true, origin: 'Nice', destination: 'Lyon' });
});

test('sans mode écrit, prend la voiture et le signale', () => {
  expect(read('Nice Carros 18 km')).toMatchObject({ travelMode: 'DRIVING', hasTravelMode: false });
});

test.each([
  ['à 8h', '2026-12-23T08:00'],
  ['avant-hier à 18:45', '2026-12-21T18:45'],
  ['lundi à 7h30', '2026-12-21T07:30'],
  ['mercredi à 9h', '2026-12-16T09:00'],
  ['le 24/12 à 9h', '2025-12-24T09:00'],
  ['3 décembre à 14h05', '2026-12-03T14:05'],
  ['le 1er mars 2025 à 10h', '2025-03-01T10:00'],
])('« %s » donne %s', (words, startTime) => {
  expect(read(`Nice Lyon ${words}`)).toMatchObject({ startTime, origin: 'Nice', destination: 'Lyon' });
});

test('sépare l\'heure de départ de la durée', () => {
  expect(read('Nice Toulon 150 km à 9h, 1h45')).toMatchObject({ startTime: '2026-12-23T09:00', duration: '105' });
  expect(read('Nice Cannes 33 km 40 min')).toMatchObject({ startTime: '', duration: '40' });
  expect(read('Nice Cannes 33,5 km')).toMatchObject({ distance: '33.5', duration: '' });
});

test('refuse une date ou une heure impossible', () => {
  expect(read('Nice Lyon le 31/02 à 8h')).toMatchObject({ startTime: '' });
  expect(read('Nice Lyon hier à 25h')).toMatchObject({ startTime: '' });
});
