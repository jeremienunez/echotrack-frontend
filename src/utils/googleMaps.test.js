import { getDirectionsLink, getEmbedMapUrl } from './googleMaps';

const route = { origin: 'Nice & Cannes', destination: 'Antibes', travelMode: 'TRAIN' };

afterEach(() => vi.unstubAllEnvs());

test('pas de carte intégrée sans clé', () => {
  vi.stubEnv('REACT_APP_GOOGLE_MAPS_API_KEY', '');
  expect(getEmbedMapUrl(route)).toBeNull();
});

test('carte intégrée avec un mode que Google connaît', () => {
  vi.stubEnv('REACT_APP_GOOGLE_MAPS_API_KEY', 'cle-de-test');
  const { searchParams } = new URL(getEmbedMapUrl(route));
  expect(searchParams.get('mode')).toBe('transit');
  expect(searchParams.get('origin')).toBe('Nice & Cannes');
});

test('lien public sans clé, sans mode pour l\'avion', () => {
  expect(new URL(getDirectionsLink(route)).searchParams.get('travelmode')).toBe('transit');
  expect(new URL(getDirectionsLink({ ...route, travelMode: 'PLANE' })).searchParams.has('travelmode')).toBe(false);
});
