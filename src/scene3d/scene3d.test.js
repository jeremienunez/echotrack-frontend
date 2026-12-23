import { roadPlace, STEPS, stateAt, stepAt } from '../components/home/story';
import { DEMO_JOURNEYS, DEMO_MONTHS, DEMO_TRIP_PLACE } from '../data/demo';
import { calculateEmissions, EMISSION_FACTORS } from '../utils/journeys';
import { createRibbon, createUnfolding, fillRibbon, ROAD_LENGTH, ROAD_START, roadAt, roundedSection, STOPS, TRIP_KM } from './curves';
import { createMaterials } from './materials';
import { profileOf, summitOf, topDayOf } from './ridge';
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

test('la trace part de la route et finit droite, à la longueur du graphique', () => {
  const { unfold } = createUnfolding(RINGS, { to: TRACE_END, length: 28 });
  const at = (t) => unfold({ t, ground: 0.06, base: 0 }).map((frame) => ({ ...frame }));
  const start = roadAt(ROAD_START);
  expect(at(0)[0].x).toBeCloseTo(start.x, 0);
  expect(at(0)[0].z).toBeCloseTo(start.z, 0);

  const straight = at(1);
  expect(lengthOf(straight)).toBeCloseTo(28, 1);
  straight.forEach(({ z, y }) => {
    expect(z).toBeCloseTo(0, 3);
    expect(y).toBeCloseTo(0);
  });
  // Le début du mois est à gauche, la fin à droite.
  expect(straight[0].x).toBeCloseTo(-14, 1);
  expect(straight.at(-1).x).toBeCloseTo(14, 1);
  // En chemin, aucun pli : deux anneaux voisins regardent presque dans la même direction.
  [0.25, 0.5, 0.75].forEach((t) => at(t).slice(1).forEach(({ dx, dz }, index, frames) => {
    const before = index ? frames[index - 1] : at(t)[0];
    expect(dx * before.dx + dz * before.dz).toBeGreaterThan(0.98);
  }));
});

test('sur une crête, la hauteur d\'un pic donne ses kilos, et la surface suit le total du mois', () => {
  const trips = [{ place: 0, kilos: 20 }, { place: 0.5, kilos: 60 }, { place: 1, kilos: 10 }];
  const profile = profileOf(trips);
  expect(summitOf(profile).kilos).toBeCloseTo(60, 0);
  expect(summitOf(profile).place).toBeCloseTo(0.5, 1);
  // Un trajet du premier ou du dernier jour tient en entier dans le mois.
  expect(profile.at(0)).toBeCloseTo(0);
  expect(profile.at(-1)).toBeCloseTo(0);

  const surfaceOf = (list) => profileOf(list).reduce((sum, kilos) => sum + kilos, 0);
  expect(surfaceOf(trips) / surfaceOf([{ place: 0.3, kilos: 90 }])).toBeCloseTo(1, 2);
  expect(surfaceOf([])).toBe(0);
});

test('le jour annoté est celui qui a le plus de kilos, tous ses trajets réunis', () => {
  const trips = [{ place: 0.1, kilos: 30, name: 'le 4' }, { place: 0.5, kilos: 20, name: 'le 16' }, { place: 0.5, kilos: 15, name: 'le 16' }];
  expect(topDayOf(trips)).toEqual({ place: 0.5, kilos: 35, name: 'le 16' });
  expect(topDayOf([])).toBeNull();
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

  expect(stateAt(0, 0)).toEqual({ travel: 0, overview: 0, unfold: 0, bilan: 0 });
  expect(stateAt(1)).toEqual({ travel: 1, overview: 1, unfold: 1, bilan: 1 });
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
  // Il s'ajoute à la fin du récit : il n'est pas déjà compté dans la crête du mois.
  expect(DEMO_MONTHS.at(-1).trips.map(({ kilos }) => kilos)).not.toContain(last.emissionsCo2);
  expect(DEMO_TRIP_PLACE).toBeGreaterThan(0.5);
  expect(DEMO_TRIP_PLACE).toBeLessThan(0.6);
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
