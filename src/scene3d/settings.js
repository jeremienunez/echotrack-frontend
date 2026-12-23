// src/scene3d/settings.js
// Le décor de chaque étape du trajet : autoroute, ligne de bus, voie ferrée, aéroports et nuages, voie verte, sentier.
import { CapsuleGeometry, CylinderGeometry, Group, SphereGeometry, TorusGeometry } from 'three';
import { lerp } from './curves';
import { legOf, RUNWAYS } from './route';
import { at, box, cylinder, disc, merge, mesh, profile, tube } from './shapes';
import { beside, PATH_ENDS, random, range, scatter, scatterAll, softStrip, strip } from './world';

const HALF_TURN = Math.PI / 2;
const CHANGE = 1; // la chaussée change juste après le début de l'étape

const [car, bus, train, plane, bike, walk] = ['DRIVING', 'TRANSIT', 'TRAIN', 'PLANE', 'BICYCLING', 'WALKING'].map(legOf);
const BUS_STOPS = [bus.from + 1.6, bus.from + 5.4];
const STATIONS = [train.from + 3.6, train.to - 2.4];
const TOWERS = [plane.from + 3.6, plane.to - 4.2];

// Côté paysage, rien ne pousse autour de ces endroits.
export const QUIET = [...BUS_STOPS, ...STATIONS, ...TOWERS];

// Objets posés à pas régulier.
const along = (gap, side, { from, to, ...rest }) => {
  return range(Math.floor((to - from) / gap) + 1, (index) => ({ ...beside(from + index * gap, side), ...rest }));
};

const person = () => ({
  vehicle: [at(new CapsuleGeometry(0.1, 0.26, 4, 12), [0, 0.56, 0], [0, 0, 0], [0.85, 1, 1.15])],
  light: [at(new SphereGeometry(0.085, 14, 10), [0, 0.86, 0]), ...[1, -1].map((side) => tube([0, 0.38, side * 0.05], [0, 0.05, side * 0.055], 0.043, 8))],
});

// Des gens qui attendent ou se promènent.
const people = (materials, places) => scatterAll(materials, person(), places.map(([s, side, turn = 0]) => {
  const spot = beside(s, side);
  return { ...spot, y: 0.08, turn: spot.turn + turn };
}));

// La voiture et le bus partagent la même chaussée.
const createRoad = (materials) => {
  const [from, to] = [PATH_ENDS[0], train.from + CHANGE];
  return [
    ...softStrip(materials.road, { width: 2.5, height: 0.09, radius: 0.045, y: -0.02, from, to }),
    ...[1.08, -1.08].map((side) => strip(materials.light, { width: 0.05, height: 0.02, y: 0.063, side, from, to })),
    scatter(box(0.62, 0.02, 0.07, 0.009, 1), materials.light, along(1.5, 0, { from: -1.4, to, y: 0.072 }), { cast: false }),
  ];
};

const createMotorway = (materials) => {
  const lamp = {
    metal: [
      new CylinderGeometry(0.028, 0.045, 2.5, 10).translate(0, 1.25, 0),
      tube([0, 2.46, 0], [0, 2.62, 0.3], 0.024), tube([0, 2.62, 0.3], [0, 2.64, 0.62], 0.022), at(box(0.13, 0.1, 0.13, 0.03), [0, 0.05, 0]),
    ],
    light: [at(box(0.12, 0.05, 0.36, 0.022), [0, 2.65, 0.78])],
    lamp: [at(box(0.09, 0.03, 0.28, 0.012, 1), [0, 2.62, 0.79])],
  };
  // Panneau de sortie sur deux poteaux, avant chaque ville.
  const sign = {
    metal: [-0.5, 0.5].map((z) => new CylinderGeometry(0.03, 0.03, 1.5, 8).translate(0, 0.75, z)),
    vehicle: [at(box(0.05, 0.66, 1.42, 0.022), [0, 1.42, 0])],
    light: [at(box(0.02, 0.07, 0.8, 0.008, 1), [-0.025, 1.55, -0.16]), at(box(0.02, 0.07, 0.52, 0.008, 1), [-0.025, 1.36, -0.3]), at(
      merge([box(0.02, 0.06, 0.26, 0.008, 1), at(box(0.02, 0.06, 0.16, 0.008, 1), [0, 0.05, 0.08], [0.8, 0, 0]), at(box(0.02, 0.06, 0.16, 0.008, 1), [0, -0.05, 0.08], [-0.8, 0, 0])]), [-0.025, 1.45, 0.46]
    )],
  };
  const [from, to] = [PATH_ENDS[0], car.to - 0.6];
  const post = [box(0.06, 0.34, 0.05, 0.012, 1).translate(0, 0.17, 0)];
  return [
    // Glissière côté paysage, bornes blanches côté caméra.
    strip(materials.metal, { width: 0.05, height: 0.13, radius: 0.02, y: 0.24, side: -1.42, from, to, cast: true }),
    scatter(merge(post), materials.metal, along(1.1, -1.46, { from, to })),
    ...scatterAll(materials, {
      light: [at(box(0.07, 0.3, 0.07, 0.02), [0, 0.15, 0])], dark: [at(box(0.075, 0.06, 0.075, 0.012, 1), [0, 0.24, 0])],
    }, along(3, 1.42, { from: 0, to })),
    ...scatterAll(materials, lamp, along(4.6, -1.72, { from: 2, to })),
    ...scatterAll(materials, sign, [5.4, 11.6].map((s) => beside(s, -2.1))),
  ];
};

const createBusLine = (materials) => {
  const shelter = {
    glass: [at(box(1.7, 1, 0.03, 0.012, 1), [0, 0.72, -0.3]), at(box(0.03, 1, 0.5, 0.012, 1), [-0.84, 0.72, -0.06])],
    dark: [at(box(1.95, 0.07, 0.86, 0.03), [0, 1.3, 0]), ...[-0.84, 0.84].map((x) => at(box(0.045, 1.25, 0.045, 0.012, 1), [x, 0.66, -0.3]))],
    wood: [at(box(1.1, 0.05, 0.26, 0.02), [0.1, 0.4, -0.12]), ...[-0.3, 0.5].map((x) => at(box(0.05, 0.32, 0.2, 0.012, 1), [x, 0.22, -0.12]))],
    lamp: [at(box(0.05, 0.86, 0.56, 0.02), [0.86, 0.72, 0.02])], // affiche éclairée
    light: [at(box(2.7, 0.09, 1.05, 0.04), [0.1, 0.045, 0])],
    metal: [new CylinderGeometry(0.022, 0.022, 1.75, 8).translate(1.3, 0.9, 0.34)],
    vehicle: [at(disc(0.2, 0.04, 28), [1.3, 1.72, 0.34], [0, HALF_TURN, 0])],
  };
  // Un petit bus blanc sur le rond du poteau.
  shelter.light.push(at(box(0.05, 0.13, 0.2, 0.03), [1.3, 1.73, 0.34]));
  const paint = BUS_STOPS.flatMap((s) => range(6, (index) => ({ ...beside(s - 1.5 + index * 0.55, -0.86), y: 0.072, turn: beside(s, 0).turn + (index % 2 ? 0.5 : -0.5) })));
  return [
    ...scatterAll(materials, shelter, BUS_STOPS.map((s) => beside(s, -1.86))),
    scatter(box(0.62, 0.02, 0.05, 0.009, 1), materials.light, paint, { cast: false }), // zigzag d'arrêt
    ...people(materials, BUS_STOPS.flatMap((s, index) => [[s + 0.35, -1.6, -1.4], [s - 0.45, -1.62, -1.9], ...(index % 2 ? [[s + 0.72, -1.56, 2.8]] : [])])),
  ];
};

const createRailway = (materials) => {
  const mast = {
    metal: [
      at(box(0.075, 2.05, 0.075, 0.016, 1), [0, 1.02, 0]), tube([0, 1.8, 0], [0, 1.98, 1.16], 0.018, 8), tube([0, 1.55, 0], [0, 1.96, 0.9], 0.015, 8),
      tube([0, 1.96, 1.16], [0, 1.76, 1.24], 0.01, 6),
    ],
    light: [at(box(0.16, 0.12, 0.16, 0.03), [0, 0.06, 0]), at(new CylinderGeometry(0.04, 0.04, 0.1, 10), [0, 1.82, 0.12], [HALF_TURN, 0, 0])],
  };
  const canopy = {
    vehicle: [at(profile([[-0.52, 0.06, 0.03], [0, 0, 0.05], [0.52, 0.06, 0.03], [0.52, 0.13, 0.03], [0, 0.07, 0.05], [-0.52, 0.13, 0.03]], 3.4, 0.015, 2), [0, 1.36, 0], [0, HALF_TURN, 0])],
    metal: [-1.2, 0, 1.2].flatMap((x) => [new CylinderGeometry(0.035, 0.04, 1.28, 10).translate(x, 0.72, 0), tube([x, 1.12, 0], [x, 1.36, 0.34], 0.018, 8), tube([x, 1.12, 0], [x, 1.36, -0.34], 0.018, 8)]),
    wood: [-0.6, 0.6].flatMap((x) => [at(box(0.7, 0.05, 0.22, 0.02), [x, 0.4, 0]), at(box(0.7, 0.2, 0.04, 0.018), [x, 0.53, -0.1]), at(box(0.06, 0.24, 0.16, 0.015, 1), [x, 0.28, 0])]),
    light: [at(disc(0.13, 0.05, 24), [1.55, 1.12, 0], [0, HALF_TURN, 0]), at(box(0.02, 0.2, 0.75, 0.01, 1), [-1.72, 1.2, 0])],
  };
  const [from, to] = [train.from + CHANGE, plane.from + CHANGE];
  return [
    ...softStrip(materials.wood, { width: 1.75, height: 0.12, radius: 0.055, y: -0.05, from, to }),
    scatter(box(0.17, 0.05, 1.2, 0.018, 1), materials.dark, along(0.4, 0, { from, to, y: 0.075 }), { cast: false }),
    ...[0.36, -0.36].map((side) => strip(materials.metal, { width: 0.055, height: 0.075, radius: 0.015, y: 0.085, side, from, to, density: 5 })),
    ...scatterAll(materials, mast, along(3.7, -1.22, { from: from + 0.3, to })),
    // Câble porteur et fil de contact.
    strip(materials.wood, { width: 0.018, height: 0.018, y: 1.955, side: -0.06, from, to, cast: true }),
    strip(materials.wood, { width: 0.018, height: 0.018, y: 1.755, side: 0, from, to, cast: true }),
    ...STATIONS.flatMap((s) => [
      strip(materials.light, { width: 1.15, height: 0.26, radius: 0.04, y: 0, side: -1.98, from: s - 2.6, to: s + 2.6, cast: true }),
      strip(materials.dark, { width: 0.05, height: 0.012, y: 0.256, side: -1.5, from: s - 2.5, to: s + 2.5 }),
    ]),
    ...scatterAll(materials, canopy, STATIONS.map((s) => ({ ...beside(s, -2.08), y: 0.2 }))),
    ...people(materials, STATIONS.flatMap((s, index) => [[s - 1.9, -1.86, -1.5], [s + 2.05, -1.82, -1.2], [s + 0.1, -1.72, index % 2 ? 1.2 : -1.7]])).map((object) => {
      object.position.y = 0.19;
      return object;
    }),
  ];
};

const puff = (x, y, z, radius) => at(new SphereGeometry(radius, 18, 12), [x, y, z], [0, 0, 0], [1, 0.72, 1]);
const CLOUD = [puff(0, 0.1, 0, 0.62), puff(0.62, 0, 0.12, 0.45), puff(-0.66, 0, -0.06, 0.48), puff(0.22, -0.02, 0.4, 0.42), puff(-0.28, 0, -0.38, 0.42), puff(1.05, -0.08, 0.02, 0.26), puff(-1.12, -0.09, 0.05, 0.28)];

const createClouds = (materials) => {
  const places = range(20, (index) => {
    const isFar = index % 3 !== 0;
    const side = isFar ? -(1.8 + random(index + 3) * 5.4) : 3.2 + random(index + 3) * 2.6;
    // Côté caméra, les nuages restent bas pour ne jamais cacher l'avion.
    return {
      ...beside(plane.from + 4 + index * ((plane.to - plane.from - 7) / 20), side), y: isFar ? 1.9 + random(index + 9) * 2.6 : 1.7 + random(index + 9) * 0.5,
      scale: (isFar ? 0.75 : 0.5) + random(index + 21) * 0.55, tone: ['#ffffff', '#f6f2ee', '#ece5e6'][index % 3],
    };
  });
  return [scatter(merge([CLOUD]), materials.clay, places)];
};

const createAirports = (materials) => {
  const bars = RUNWAYS.flatMap(([from, to]) => [from + 1.6, to - 0.6]).flatMap((s) => range(8, (index) => ({ ...beside(s, (index - 3.5) * 0.25), y: 0.068 })));
  const lights = RUNWAYS.flatMap(([from, to]) => [1.36, -1.36].flatMap((side) => along(0.95, side, { from, to, y: 0.05 })));
  const tower = {
    clay: [new CylinderGeometry(0.17, 0.26, 1.9, 20).translate(0, 0.95, 0), at(box(2.1, 0.5, 0.75, 0.05), [1.25, 0.25, 0.1])],
    glass: [new CylinderGeometry(0.42, 0.31, 0.32, 20).translate(0, 2.05, 0), at(box(1.8, 0.2, 0.78, 0.02, 1), [1.25, 0.28, 0.1])],
    vehicle: [new CylinderGeometry(0.46, 0.44, 0.08, 20).translate(0, 2.24, 0)],
    metal: [new CylinderGeometry(0.012, 0.016, 0.5, 6).translate(0, 2.5, 0)],
  };
  return [
    ...RUNWAYS.flatMap(([from, to]) => softStrip(materials.road, { width: 2.5, height: 0.08, radius: 0.04, y: -0.02, from, to })),
    scatter(box(0.7, 0.02, 0.13, 0.009, 1), materials.light, bars, { cast: false }),
    scatter(box(0.7, 0.02, 0.09, 0.009, 1), materials.light, RUNWAYS.flatMap(([from, to]) => along(1.35, 0, { from: from + 2, to: to - 1.4, y: 0.064 })), { cast: false }),
    scatter(new SphereGeometry(0.055, 10, 8), materials.lamp, lights),
    ...scatterAll(materials, tower, TOWERS.map((s) => beside(s, -2.7))),
  ];
};

const tuft = () => range(5, (index) => tube([0, 0, 0], [Math.cos(index * 1.26) * 0.09, 0.2 + (index % 2) * 0.07, Math.sin(index * 1.26) * 0.09], 0.017, 4));

const createCycleway = (materials) => {
  // Marquage : un vélo au sol, deux roues et un cadre.
  const mark = [
    ...[-0.21, 0.21].map((x) => at(new TorusGeometry(0.13, 0.017, 6, 24), [x, 0, 0], [HALF_TURN, 0, 0], [1, 1, 0.3])),
    ...[[[-0.21, 0], [-0.07, 0.17]], [[-0.07, 0.17], [0.15, 0.17]], [[0.15, 0.17], [0, 0]], [[0, 0], [-0.21, 0]], [[0.21, 0], [0.13, 0.24]], [[-0.07, 0.17], [0, 0]]]
      .map(([from, to]) => at(tube([from[0], 0, -from[1]], [to[0], 0, -to[1]], 0.016, 5), [0, 0, 0], [0, 0, 0], [1, 0.3, 1])),
  ];
  const post = { wood: [at(box(0.09, 0.5, 0.09, 0.025), [0, 0.25, 0])], light: [at(box(0.096, 0.05, 0.096, 0.02, 1), [0, 0.42, 0])] };
  const [from, to] = [bike.from + CHANGE, walk.from + CHANGE];
  const lavender = range((to - from) / 0.42, (index) => ({ ...beside(from + index * 0.42, 1.42 + random(index) * 0.24), turn: random(index) * 6, scale: 0.8 + random(index + 5) * 0.6 }));
  // Haltes vélo : un arceau, un banc.
  const rest = {
    metal: range(3, (index) => at(new TorusGeometry(0.2, 0.022, 8, 20, Math.PI), [index * 0.32 - 1.3, 0.24, 0], [0, HALF_TURN, 0], [1, 1.25, 1])),
    wood: [at(box(0.85, 0.06, 0.26, 0.022), [0.35, 0.3, 0]), at(box(0.85, 0.16, 0.05, 0.02), [0.35, 0.48, -0.13]), ...[0.02, 0.68].map((x) => at(box(0.06, 0.3, 0.22, 0.016, 1), [x, 0.15, 0]))],
  };
  return [
    ...softStrip(materials.path, { width: 1.7, height: 0.08, radius: 0.04, y: -0.015, from, to }),
    scatter(box(0.4, 0.02, 0.05, 0.009, 1), materials.wood, along(1, 0, { from, to, y: 0.06 }), { cast: false }),
    scatter(merge(mark), materials.wood, along(3.4, 0.42, { from: from + 1, to, y: 0.066 }), { cast: false }),
    ...scatterAll(materials, post, along(1.4, -1.1, { from: from + 0.3, to: to - 0.8 })),
    strip(materials.wood, { width: 0.045, height: 0.07, radius: 0.02, y: 0.29, side: -1.1, from: from + 0.3, to: to - 0.8, cast: true }),
    scatter(merge(tuft()), materials.wood, lavender),
    ...scatterAll(materials, rest, [bike.from + 3.4, bike.from + 7].map((s) => beside(s, -1.6))),
  ];
};

const WALLS = [walk.from + 1.4, walk.from + 5.2];

const createFootpath = (materials) => {
  const [from, to] = [walk.from + CHANGE, PATH_ENDS[1]];
  const stones = range((to - from) / 0.46, (index) => {
    const seed = random(index + 200);
    return { ...beside(from + index * 0.46, (seed - 0.5) * 0.26 + (index % 2 ? 0.14 : -0.14)), y: 0.035, turn: seed * 6, scale: [0.24 + seed * 0.08, 0.05, 0.19 + random(index + 300) * 0.06], tone: ['#ffffff', '#ece5e6', '#d9cdd4'][index % 3] };
  });
  const signpost = {
    wood: [new CylinderGeometry(0.035, 0.045, 1.35, 10).translate(0, 0.67, 0)],
    vehicle: [at(profile([[-0.3, -0.08, 0.02], [0.26, -0.08, 0.02], [0.4, 0, 0.02], [0.26, 0.08, 0.02], [-0.3, 0.08, 0.02]], 0.05, 0.012, 2), [0.1, 1.2, 0.04], [0, 0.25, 0])],
    light: [at(profile([[-0.3, -0.08, 0.02], [0.26, -0.08, 0.02], [0.4, 0, 0.02], [0.26, 0.08, 0.02], [-0.3, 0.08, 0.02]], 0.05, 0.012, 2), [-0.08, 0.98, 0.04], [0, Math.PI - 0.35, 0])],
  };
  const tufts = range(44, (index) => ({ ...beside(lerp(from, to, random(index + 500)), (index % 2 ? 1 : -1) * (0.78 + random(index + 700) * 1.1)), turn: random(index) * 6, scale: 0.6 + random(index + 900) * 0.7 }));
  // Muret de pierres sèches, par tronçons.
  const wall = WALLS.map((start, part) => range(13, (index) => range(2, (level) => ({
    ...beside(start + index * 0.21 + level * 0.1, -1.4), y: 0.09 + level * 0.15, turn: random(index + part) * 0.5 + beside(start, 0).turn,
    scale: [0.23, 0.17, 0.22 + random(index * 3 + level) * 0.06], tone: ['#ffffff', '#ece5e6', '#d9cdd4'][(index + level) % 3],
  })))).flat(2);
  return [
    ...softStrip(materials.soil, { width: 1.15, height: 0.06, radius: 0.03, y: -0.015, from, to }),
    scatter(new SphereGeometry(1, 12, 6), materials.clay, stones),
    scatter(merge(tuft()), materials.wood, tufts),
    scatter(new SphereGeometry(0.62, 8, 6), materials.clay, wall),
    ...scatterAll(materials, signpost, [beside(walk.from + 2.6, -1.05), beside(walk.to - 0.6, 1.05)]),
    ...people(materials, [[walk.from + 4.6, -0.95, Math.PI], [walk.from + 6.6, 0.95, 0], [walk.from + 6.9, 1.1, 0.3]]),
  ];
};

// Aux changements de véhicule, une petite place ronde relie les deux chaussées.
const createPlazas = (materials) => [train, plane, bike, walk].map(({ from }) => {
  const { x, z } = beside(from + CHANGE, 0);
  return mesh(cylinder(1.85, 0.1, 0.05, 48), materials.path, [x, -0.022, z], { cast: false, receive: true });
});

export const createSettings = (materials) => {
  const group = new Group();
  [createRoad, createMotorway, createBusLine, createRailway, createAirports, createClouds, createCycleway, createFootpath, createPlazas]
    .forEach((create) => group.add(...create(materials)));
  return group;
};
