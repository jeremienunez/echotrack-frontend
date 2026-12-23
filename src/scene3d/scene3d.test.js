import { STEPS, stateAt, stepAt, travelledAt } from '../components/home/story';
import { DEMO_JOURNEYS, DEMO_MONTHS } from '../data/demo';
import { calculateEmissions, EMISSION_FACTORS } from '../utils/journeys';
import {
  coilHeight, createRibbon, createWinding, fillRibbon, ROAD_LENGTH, roadAt, roundedSection, STOPS, TRIP_KM
} from './curves';
import { createMaterials } from './materials';
import { createSetting } from './settings';
import { createVehicles } from './vehicles';

const RINGS = 420;

const lengthOf = (frames) => frames.slice(1).reduce(
  (total, { x, z }, index) => total + Math.hypot(x - frames[index].x, z - frames[index].z), 0
);

test('la route va de Nice à Lyon, sans virage serré', () => {
  expect(STOPS.map(({ name }) => name)).toEqual(['Nice', 'Fréjus', 'Aix', 'Avignon', 'Valence', 'Lyon']);
  const places = STOPS.map(({ s }) => s);
  expect(places).toEqual([...places].sort((a, b) => a - b));
  expect(places.at(-1)).toBeCloseTo(ROAD_LENGTH);

  // Rayon de courbure : la trace fait 0,5 de large, elle ne doit jamais se replier sur elle-même.
  for (let s = 1; s < ROAD_LENGTH - 1; s += 0.5) {
    const [before, after] = [roadAt(s - 0.5), roadAt(s + 0.5)];
    const turn = Math.abs(Math.asin(before.dx * after.dz - before.dz * after.dx));
    expect(turn).toBeLessThan(0.25);
  }
});

test('la trace garde sa longueur du début à la fin de l\'enroulement', () => {
  const wind = createWinding(RINGS);
  const flat = lengthOf(wind({ t: 0, tall: 0.85, ground: 0, base: 0 }).map((frame) => ({ ...frame })));

  [0.1, 0.4, 0.7, 1].forEach((t) => {
    expect(lengthOf(wind({ t, tall: 0.85, ground: 0, base: 0 })) / flat).toBeCloseTo(1, 1);
  });
});

test('la trace part de la route et finit en colonne centrée', () => {
  const wind = createWinding(RINGS);
  const [first] = wind({ t: 0, tall: 0.85, ground: 0.06, base: 3 });
  const start = roadAt(1.4);
  expect(first.x).toBeCloseTo(start.x, 0);
  expect(first.z).toBeCloseTo(start.z, 0);

  const coil = wind({ t: 1, tall: 0.85, ground: 0.06, base: 3 });
  coil.forEach(({ x, z }) => expect(Math.hypot(x, z)).toBeLessThan(2.4));
  expect(coil[0].y).toBeCloseTo(3);
  expect(coil.at(-1).y + 0.85).toBeCloseTo(3 + coilHeight(0.85), 1);
});

test('le ruban est fermé aux deux bouts, avec des normales de longueur 1', () => {
  const points = roundedSection(0.5, 0.85, 0.16, 4);
  const ribbon = createRibbon(10, points.length);
  fillRibbon(ribbon, { points, middle: 0.4 }, (ring) => ({ x: ring, y: 0, z: 0, dx: 1, dz: 0 }));

  expect(Math.max(...ribbon.indices)).toBeLessThan(ribbon.positions.length / 3);
  for (let index = 0; index < ribbon.normals.length; index += 3) {
    expect(Math.hypot(...ribbon.normals.slice(index, index + 3))).toBeCloseTo(1);
  }
  expect(ribbon.normals[0]).toBe(-1);
  expect(ribbon.normals.at(-3)).toBe(1);
});

test('le récit avance dans l\'ordre et finit sur le mois', () => {
  expect(STEPS.map(({ from }) => stepAt(from))).toEqual(STEPS.map((_, index) => index));
  expect(stepAt(1)).toBe(STEPS.length - 1);
  // Chaque vue fixe appartient bien à son étape.
  expect(STEPS.map(({ still }) => stepAt(still))).toEqual(STEPS.map((_, index) => index));

  expect(stateAt(0, 0)).toEqual({ travel: 0, overview: 0, coil: 0, bilan: 0 });
  expect(stateAt(1)).toEqual({ travel: 1, overview: 1, coil: 1, bilan: 1 });
  expect(travelledAt(0.03)).toBe(0);
  expect(travelledAt(0.5)).toBe(1);
});

test('le trajet de l\'animation est le dernier du mois, calculé par l\'application', () => {
  const last = DEMO_JOURNEYS.at(-1);
  expect([last.distance, last.emissionsCo2]).toEqual([TRIP_KM, calculateEmissions(TRIP_KM, 'DRIVING')]);
  expect(DEMO_MONTHS).toHaveLength(6);
  // Il s'ajoute à la fin du récit : il n'est pas déjà compté dans la colonne du mois.
  expect(DEMO_MONTHS.at(-1).layers).not.toContain(last.emissionsCo2);
});

// Une forme mal calculée donne des coordonnées NaN : l'objet disparaît sans erreur.
const checkShapes = (object) => {
  let triangles = 0;
  object.traverse(({ geometry, material, count = 1 }) => {
    if (!geometry) return;
    const { array } = geometry.attributes.position;
    expect(material).toBeDefined();
    expect(array.every(Number.isFinite)).toBe(true);
    triangles += ((geometry.index?.count ?? array.length / 3) / 3) * count;
  });
  return triangles;
};

test('chaque mode de transport a son véhicule et son décor', () => {
  const materials = createMaterials();
  const vehicles = createVehicles(materials);
  expect(Object.keys(vehicles).sort()).toEqual(Object.keys(EMISSION_FACTORS).sort());

  Object.entries(vehicles).forEach(([mode, { parts, animate }]) => {
    animate(12.3, 1);
    parts.forEach(({ object }) => expect(checkShapes(object)).toBeGreaterThan(1000));
    const layers = createSetting(materials, mode);
    // Assez de détails pour être beau, assez peu pour un téléphone.
    const triangles = layers.reduce((total, { group }) => total + checkShapes(group), 0);
    expect(triangles).toBeGreaterThan(5000);
    expect(triangles).toBeLessThan(260000);
  });
});
