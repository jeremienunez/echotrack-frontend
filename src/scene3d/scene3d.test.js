import { roadPlace, STEPS, stateAt, stepAt } from '../components/home/story';
import { DEMO_JOURNEYS, DEMO_MONTHS } from '../data/demo';
import { calculateEmissions, EMISSION_FACTORS } from '../utils/journeys';
import { createRibbon, createWinding, fillRibbon, ROAD_LENGTH, ROAD_START, roadAt, roundedSection, STOPS, TRIP_KM } from './curves';
import { createMaterials } from './materials';
import { altitudeAt, kilometresAt, kilosAt, LEGS, ROAD_STOP, TRACE_END, traceHeightAt, TRIP_KILOS, vehicleAt } from './route';
import { createSettings } from './settings';
import { createMorph, createVehicles } from './vehicles';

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
  const { wind } = createWinding(RINGS);
  const flat = lengthOf(wind({ t: 0, ground: 0, base: 0 }).map((frame) => ({ ...frame })));

  [0.1, 0.4, 0.7, 1].forEach((t) => expect(lengthOf(wind({ t, ground: 0, base: 0 })) / flat).toBeCloseTo(1, 1));
});

test('la trace part de la route et finit en colonne centrée, chaque tour posé sur le précédent', () => {
  const { wind, height } = createWinding(RINGS, { to: TRACE_END, heightAt: traceHeightAt });
  const [first] = wind({ t: 0, ground: 0.06, base: 3 });
  const start = roadAt(ROAD_START);
  expect(first.x).toBeCloseTo(start.x, 0);
  expect(first.z).toBeCloseTo(start.z, 0);

  const coil = wind({ t: 1, ground: 0.06, base: 3 });
  coil.forEach(({ x, z }) => expect(Math.hypot(x, z)).toBeLessThan(2.4));
  expect(coil[0].y).toBeCloseTo(3);

  const step = (TRACE_END - ROAD_START) / (RINGS - 1);
  const turn = Math.round((Math.PI * 4) / step);
  const topAt = (ring) => coil[ring].y + traceHeightAt(ROAD_START + ring * step);
  for (let ring = turn + 2; ring < RINGS; ring += 1) expect(Math.abs(coil[ring].y - topAt(ring - turn))).toBeLessThan(0.12);
  expect(Math.max(...coil.map((_, ring) => topAt(ring)))).toBeCloseTo(3 + height, 1);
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

test('le récit passe par tous les modes, dans l\'ordre, et finit sur l\'essai', () => {
  expect(STEPS.map(({ from }) => stepAt(from))).toEqual(STEPS.map((_, index) => index));
  expect(STEPS.at(stepAt(1)).id).toBe('essai');
  // Chaque vue fixe appartient bien à son étape, et montre le bon véhicule.
  expect(STEPS.map(({ still }) => stepAt(still))).toEqual(STEPS.map((_, index) => index));
  LEGS.forEach(({ mode }) => {
    const { still } = STEPS.find(({ id }) => id === mode);
    expect(vehicleAt(roadPlace(stateAt(still)))).toEqual({ from: mode, to: mode, t: 1 });
  });

  expect(stateAt(0, 0)).toEqual({ travel: 0, overview: 0, coil: 0, bilan: 0 });
  expect(stateAt(1)).toEqual({ travel: 1, overview: 1, coil: 1, bilan: 1 });
});

test('les étapes couvrent tout le trajet, avec les facteurs de l\'application', () => {
  expect(LEGS.map(({ mode }) => mode).sort()).toEqual(Object.keys(EMISSION_FACTORS).sort());
  expect(LEGS.reduce((total, { distance }) => total + distance, 0)).toBeCloseTo(TRIP_KM);
  LEGS.forEach(({ mode, distance, kilos }) => expect(kilos).toBeCloseTo(calculateEmissions(distance, mode), 1));
  expect(kilometresAt(ROAD_STOP)).toBeCloseTo(TRIP_KM);
  expect(kilosAt(ROAD_START)).toBe(0);
  expect(TRIP_KILOS).toBeCloseTo(LEGS.reduce((total, { kilos }) => total + kilos, 0));
});

test('le véhicule se transforme sans saut, et l\'avion est au sol à chaque bout de son étape', () => {
  LEGS.slice(1).forEach(({ from, mode }, index) => {
    const middle = vehicleAt(from);
    expect(middle).toMatchObject({ from: LEGS[index].mode, to: mode });
    expect(middle.t).toBeCloseTo(0.5);
    expect(altitudeAt(from)).toBe(0);
  });
  for (let s = ROAD_START; s < ROAD_STOP; s += 0.1) {
    expect(Math.abs(traceHeightAt(s + 0.1) - traceHeightAt(s))).toBeLessThan(0.15);
    expect(Math.abs(altitudeAt(s + 0.1) - altitudeAt(s))).toBeLessThan(0.06);
  }
  const plane = LEGS.find(({ mode }) => mode === 'PLANE');
  expect(altitudeAt((plane.from + plane.to) / 2)).toBeGreaterThan(2);
});

test('le trajet de l\'essai est le dernier du mois', () => {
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

test('chaque mode a son véhicule, et toutes les coques se transforment l\'une en l\'autre', () => {
  const materials = createMaterials();
  const vehicles = createVehicles(materials);
  expect(Object.keys(vehicles).sort()).toEqual(Object.keys(EMISSION_FACTORS).sort());

  Object.values(vehicles).forEach(({ object, hull, animate }) => {
    animate(12.3, 1, 0);
    expect(checkShapes(object)).toBeGreaterThan(1000);
    expect(hull.attributes.position.count).toBe(vehicles.DRIVING.hull.attributes.position.count);
  });

  const morph = createMorph(vehicles, materials.vehicle);
  const positionsAt = (t) => {
    morph.shape('TRAIN', 'PLANE', t);
    checkShapes(morph.object);
    return [...morph.object.geometry.attributes.position.array];
  };
  expect(positionsAt(0)).toEqual([...vehicles.TRAIN.hull.attributes.position.array]);
  expect(positionsAt(1)[100]).toBeCloseTo(vehicles.PLANE.hull.attributes.position.array[100]);
});

test('le décor reste assez léger pour un téléphone', () => {
  const triangles = checkShapes(createSettings(createMaterials()));
  expect(triangles).toBeGreaterThan(20000);
  expect(triangles).toBeLessThan(200000);
});
