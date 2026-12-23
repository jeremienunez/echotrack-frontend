// src/scene3d/world.js
// Le pays traversé, commun à tous les modes : la mer, les collines, les villes. Et de quoi poser des objets le long de la route.
import {
  BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, Object3D, SphereGeometry
} from 'three';
import { createRibbon, fillRibbon, lerp, ROAD_LENGTH, roadAt, roundedSection, STOPS } from './curves';
import { at, box, cylinder, lathe, merge, mesh, profile, tube } from './shapes';

export const LAND_WIDTH = 9.6;
const LAND_ENDS = [-0.6, ROAD_LENGTH + 2.4];
export const PATH_ENDS = [-0.8, ROAD_LENGTH + 2.6];

export const random = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

export const range = (count, create) => Array.from({ length: count }, (_, index) => create(index));

export const toGeometry = ({ positions, normals, indices }) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3).setUsage(DynamicDrawUsage));
  geometry.setIndex(new BufferAttribute(indices, 1));
  return geometry;
};

// Un point à côté de la route : side > 0 à droite du sens de marche, vers la caméra.
export const beside = (s, side) => {
  const { x, z, dx, dz } = roadAt(s);
  return { x: x - dz * side, z: z + dx * side, turn: -Math.atan2(dz, dx) };
};

// Bande continue le long de la route : terre, chaussée, rail, câble.
export const strip = (material, { width, height, radius = height / 2, y = 0, side = 0, from = PATH_ENDS[0], to = PATH_ENDS[1], density = 3.2, cast = false }) => {
  const points = roundedSection(width, height, radius, width > 1 ? 5 : 2);
  const rings = Math.max(8, Math.round((to - from) * density));
  const ribbon = createRibbon(rings, points.length);
  fillRibbon(ribbon, { points, middle: height / 2 }, (ring) => {
    const s = lerp(from, to, ring / (rings - 1));
    return { ...roadAt(s), ...beside(s, side), y };
  });
  return mesh(toGeometry(ribbon), material, [0, 0, 0], { cast, receive: true });
};

// Bande aux deux bouts ronds.
export const softStrip = (material, options) => {
  const { width, height, radius = height / 2, y = 0, side = 0, from = PATH_ENDS[0], to = PATH_ENDS[1] } = options;
  return [
    strip(material, options),
    ...[from, to].map((s) => {
      const { x, z } = beside(s, side);
      return mesh(cylinder(width / 2, height, Math.min(radius, height / 2), 48), material, [x, y - 0.003, z], { cast: false, receive: true });
    }),
  ];
};

const PART = 14;
const helper = new Object3D();
const tint = new Color();

// Beaucoup de fois le même objet, en un seul dessin. Une place : { x, y, z, turn, scale, tone }.
export const scatter = (geometry, material, places, { cast = true, receive = true } = {}) => {
  const object = new InstancedMesh(geometry, material, places.length);
  places.forEach(({ x, y = 0, z, turn = 0, roll = 0, scale = 1, tone }, index) => {
    helper.position.set(x, y, z);
    helper.rotation.set(0, turn, roll);
    if (typeof scale === 'number') helper.scale.setScalar(scale);
    else helper.scale.set(...scale);
    helper.updateMatrix();
    object.setMatrixAt(index, helper.matrix);
    if (tone) object.setColorAt(index, tint.set(tone));
  });
  object.castShadow = cast;
  object.receiveShadow = receive;
  return object;
};

// Une longue série, rangée dans l'ordre de la route : par morceaux, pour ne pas dessiner ceux qui sont hors de l'image.
const scatterInParts = (geometry, material, places, options) => range(Math.ceil(places.length / PART), (index) => (
  scatter(geometry, material, places.slice(index * PART, (index + 1) * PART), options)
));

// Le même objet à plusieurs matières, posé aux mêmes endroits : { clay: géométries, wood: géométries }.
export const scatterAll = (materials, parts, places, options) => Object.entries(parts)
  .map(([name, geometries]) => scatter(merge([geometries]), materials[name], places, options));

// Trois tons de feuillage, du blanc à une prune très pâle.
const LEAVES = ['#ffffff', '#efe9e2', '#d9cdd4', '#c4b3bd'];
export const leafTone = (seed) => LEAVES[Math.floor(random(seed * 3.7 + 5) * LEAVES.length)];

const crown = (x, y, z, radius, squash = 0.86) => at(new SphereGeometry(radius, 12, 8), [x, y, z], [0, 0, 0], [1, squash, 1]);
const trunk = (height, radius = 0.05) => at(new CylinderGeometry(radius * 0.7, radius, height, 8), [0, height / 2, 0]);

const TREES = {
  // Feuillu : plusieurs boules, pour une vraie silhouette.
  round: { leaves: [crown(0, 0.92, 0, 0.36), crown(0.2, 0.74, 0.1, 0.25), crown(-0.19, 0.76, -0.08, 0.27), crown(0.02, 0.7, -0.2, 0.22), crown(-0.05, 0.72, 0.2, 0.22)], wood: [trunk(0.6)] },
  // Pin parasol de la côte.
  pine: { leaves: [crown(0, 1.24, 0, 0.46, 0.42), crown(0.24, 1.17, 0.12, 0.28, 0.45), crown(-0.24, 1.18, -0.1, 0.3, 0.45)], wood: [trunk(1.16, 0.045), tube([0, 0.8, 0], [0.2, 1.1, 0.08], 0.022, 6), tube([0, 0.86, 0], [-0.2, 1.12, -0.06], 0.02, 6)] },
  // Cyprès de Provence.
  cypress: { leaves: [lathe([[0, 0.14], [0.13, 0.22], [0.175, 0.5], [0.16, 0.95], [0.09, 1.4], [0, 1.68]], 14)], wood: [trunk(0.24, 0.04)] },
  // Sapin en trois étages, vers les Alpes.
  fir: { leaves: range(3, (level) => at(new ConeGeometry(0.4 - level * 0.09, 0.56, 14), [0, 0.52 + level * 0.32, 0])), wood: [trunk(0.34)] },
};

const palm = () => ({
  leaves: range(9, (index) => {
    const angle = (index / 9) * Math.PI * 2;
    return range(3, (part) => {
      const [from, to] = [part / 3, (part + 1) / 3];
      const point = (t) => [Math.cos(angle) * t * 0.56, 1.32 + Math.sin(t * 2.5) * 0.17 - t * t * 0.24, Math.sin(angle) * t * 0.56];
      return tube(point(from), point(to), 0.032 * (1 - part * 0.25), 6);
    });
  }),
  wood: [tube([0.06, 0, 0], [0.02, 0.7, 0], 0.04, 8), tube([0.02, 0.7, 0], [0, 1.32, 0], 0.034, 8)],
});

// Maison d'un étage : murs, toit à deux pans, porte, fenêtres, cheminée.
const house = () => ({
  clay: [at(box(1.05, 0.62, 0.8, 0.04), [0, 0.31, 0]), at(box(0.13, 0.3, 0.13, 0.02, 1), [0.28, 0.98, 0.16])],
  wood: [at(profile([[-0.5, 0, 0.03], [0.5, 0, 0.03], [0, 0.42, 0.07]], 1.2, 0.03, 2), [0, 0.6, 0], [0, Math.PI / 2, 0])],
  window: [1, -1].flatMap((side) => [
    ...[-0.3, 0.3].map((x) => at(box(0.17, 0.2, 0.03, 0.02, 1), [x, 0.36, side * 0.395])),
    at(box(0.17, 0.36, 0.03, 0.02, 1), [0, 0.2, side * 0.395]),
  ]),
});

// Repère de carte : une bille au bout d'une pointe.
export const createPin = (materials) => {
  const [radius, center] = [0.42, 1.05];
  const start = -Math.acos(radius / center); // où la pointe devient tangente à la bille
  const arc = range(25, (index) => {
    const angle = lerp(start - 0.12, Math.PI / 2, index / 24);
    return [Math.cos(angle) * radius, center + Math.sin(angle) * radius];
  });
  return mesh(lathe([[0, 0], [0.03, 0.02], ...arc], 40), materials.vehicle);
};

const RHONE = [STOPS[3].s - 1, ROAD_LENGTH - 9]; // d'Avignon à l'entrée de Lyon
const RHONE_SIDE = 3.75;
const FIELDS = [[19, 3.2], [27, 3.3], [RHONE[0] - 5, 3.2], [RHONE[0] + 9, -2.75]]; // [distance, côté]
const CROPS = 48; // plants par parcelle
const COAST = 17; // la route longe la mer jusqu'à Fréjus

const createLandmarks = (materials) => {
  const world = new Group();
  const put = (object, s, side, turn = 0) => {
    const spot = beside(s, side);
    object.position.set(spot.x, 0, spot.z);
    object.rotation.y = spot.turn + turn;
    world.add(object);
  };
  const build = (parts) => {
    const object = new Group();
    Object.entries(parts).forEach(([name, geometries]) => object.add(mesh(merge(geometries), materials[name], [0, 0, 0], { receive: true })));
    return object;
  };
  // Nice : un grand hôtel à coupole sur la promenade.
  put(build({
    clay: [at(box(2.5, 1.15, 0.85, 0.05), [0, 0.575, 0]), at(cylinder(0.4, 1.35, 0.05, 28), [1.2, 0, 0.12]), at(box(2.3, 0.18, 0.7, 0.05), [0, 1.2, 0])],
    wood: [at(new SphereGeometry(0.41, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), [1.2, 1.34, 0.12], [0, 0, 0], [1, 1.1, 1]), at(new ConeGeometry(0.05, 0.3, 10), [1.2, 1.9, 0.12])],
    window: range(3, (floor) => range(7, (index) => at(box(0.15, 0.2, 0.87, 0.02, 1), [-1.05 + index * 0.31, 0.27 + floor * 0.33, 0]))),
  }), 2.6, -3.1);
  // Avignon : le palais, ses tours et ses créneaux.
  const keep = (x, height, width) => [
    at(box(width, height, width, 0.03), [x, height / 2, 0]),
    ...range(4, (side) => range(3, (index) => at(
      box(width * 0.2, 0.13, 0.07, 0.01, 1), [x + Math.cos((side * Math.PI) / 2) * (width / 2 - 0.04) + Math.sin((side * Math.PI) / 2) * (index - 1) * width * 0.38, height + 0.05,
        Math.sin((side * Math.PI) / 2) * (width / 2 - 0.04) + Math.cos((side * Math.PI) / 2) * (index - 1) * width * 0.38], [0, Math.PI / 2 - (side * Math.PI) / 2, 0]
    ))),
  ];
  put(build({
    clay: [keep(-1, 1.7, 0.72), keep(0.1, 1.15, 0.85), keep(1.1, 2.1, 0.66), at(box(2.6, 0.85, 0.6, 0.03), [0, 0.42, 0])],
    window: [-0.6, -0.2, 0.45, 0.75].map((x) => at(box(0.09, 0.34, 0.62, 0.03), [x, 0.5, 0])),
  }), STOPS[3].s + 1, -3.3);
  // Lyon : la basilique sur sa colline, et la tour ronde au toit pointu.
  put(build({
    land: [at(new SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), [0, -0.04, 0], [0, 0, 0], [2, 0.85, 1.25])],
    clay: [at(box(1.1, 0.8, 0.55, 0.04), [0, 1.12, 0]), ...[[-0.5, -0.26], [0.5, -0.26], [-0.5, 0.26], [0.5, 0.26]].map(([x, z]) => at(new CylinderGeometry(0.12, 0.14, 1.35, 8), [x, 1.3, z]))],
    wood: [at(profile([[-0.33, 0, 0.02], [0.33, 0, 0.02], [0, 0.24, 0.04]], 1, 0.02, 2), [0, 1.5, 0], [0, Math.PI / 2, 0]), ...[[-0.5, -0.26], [0.5, -0.26], [-0.5, 0.26], [0.5, 0.26]].map(([x, z]) => at(new ConeGeometry(0.17, 0.2, 8), [x, 2.06, z]))],
    window: [-0.22, 0, 0.22].map((x) => at(box(0.1, 0.36, 0.57, 0.04), [x, 1.16, 0])),
  }), ROAD_LENGTH - 10.4, -3.4);
  put(build({
    clay: [at(cylinder(0.52, 4.3, 0.05, 32), [0, 0, 0])],
    wood: [at(new ConeGeometry(0.5, 0.95, 32), [0, 4.76, 0])],
    window: range(11, (floor) => at(new CylinderGeometry(0.527, 0.527, 0.15, 32, 1, true), [0, 0.42 + floor * 0.36, 0])),
  }), ROAD_LENGTH - 1.2, -3.2);
  return world;
};

const createCity = (materials) => {
  const [towers, windows, roofs] = [[], [], []];
  for (let index = 0; index < 27; index += 1) {
    const s = ROAD_LENGTH - 7 + Math.floor(index / 3) * 1.2;
    const row = index % 3;
    if (row === 2 && Math.abs(s - (ROAD_LENGTH - 1.2)) < 1.2) continue; // la tour ronde
    const side = [3.1, -2.55, -3.75][row] - random(index + 7) * 0.25;
    const tall = [0.6 + random(index + 11) * 0.45, 1.1 + random(index + 11) * 1.5, 1.8 + random(index + 11) * 2.2][row];
    const spot = beside(s, side);
    towers.push({ ...spot, y: tall / 2, scale: [0.92, tall, 0.92] });
    if (index % 2) roofs.push({ ...spot, y: tall + 0.06, scale: [0.4, 0.14, 0.5] });
    for (let floor = 0; floor < Math.floor((tall - 0.12) / 0.3); floor += 1) {
      const y = 0.28 + floor * 0.3;
      [-0.26, 0, 0.26].forEach((across, column) => {
        const [cos, sin] = [Math.cos(spot.turn), Math.sin(spot.turn)];
        const seed = index * 31 + floor * 7 + column;
        if (random(seed) > 0.18) windows.push({ x: spot.x + across * cos, z: spot.z - across * sin, y, turn: spot.turn, scale: [0.15, 0.17, 0.935] });
        if (random(seed + 0.5) > 0.18) windows.push({ x: spot.x + across * sin, z: spot.z + across * cos, y, turn: spot.turn, scale: [0.935, 0.17, 0.15] });
      });
    }
  }
  const block = box(1, 1, 1, 0.045, 2);
  return [
    scatter(block, materials.clay, towers), scatter(block, materials.wood, roofs),
    scatter(box(1, 1, 1, 0.02, 1), materials.window, windows, { cast: false }),
  ];
};

// quiet : les endroits, côté paysage, où rien ne doit pousser.
export const createWorld = (materials, quiet = []) => {
  const world = new Group();
  world.add(
    ...softStrip(materials.land, { width: LAND_WIDTH, height: 1.7, radius: 0.75, y: -1.7, from: LAND_ENDS[0], to: LAND_ENDS[1] }),
    // La Méditerranée au départ, le Rhône jusqu'à Lyon.
    ...softStrip(materials.water, { width: 8.6, height: 1.2, radius: 0.4, y: -1.75, side: -7.4, from: 0.4, to: COAST }),
    ...softStrip(materials.water, { width: 0.95, height: 0.07, y: -0.045, side: RHONE_SIDE, from: RHONE[0], to: RHONE[1] })
  );

  const hills = [];
  for (let s = COAST + 5; s < ROAD_LENGTH - 13; s += 5.6) {
    const size = 1 + random(s) * 0.85;
    hills.push({ ...beside(s, -(4.75 - size * 0.7)), y: -0.05, scale: [size * 1.65, size * (0.7 + random(s + 2) * 0.35), size * 0.95], s, size });
  }

  const landmarks = [[2.6, 2], [STOPS[3].s + 1, 2.2]];
  const isFree = (s, side) => (
    !hills.some((hill) => side < 0 && Math.abs(hill.s - s) < hill.size * 1.8)
    && !landmarks.some(([place, reach]) => side < 0 && Math.abs(place - s) < reach)
    // Place nette autour des gares, des arrêts et des tours de contrôle.
    && !(side < 0 && side > -2.9 && quiet.some((place) => Math.abs(place - s) < 2.9))
    && !FIELDS.some(([place, across]) => Math.abs(place - s) < 2.3 && Math.abs(across - side) < 1.3)
    && !(side > 2.9 && s > RHONE[0] - 1 && s < RHONE[1] + 1)
  );
  const houses = [];
  const planted = Object.fromEntries([...Object.keys(TREES), 'palm'].map((kind) => [kind, []]));
  for (let index = 0; index < 210; index += 1) {
    const s = (index / 210) * (ROAD_LENGTH - 9) - 1.6;
    const seed = random(index);
    const isNear = index % 3 === 0;
    const side = isNear ? 2.35 + random(index + 40) * 1.8 : -(2.1 + random(index + 40) * 2.2);
    const spot = { ...beside(s, side), s, turn: seed * 6 };
    if (index % 12 === 4 && isFree(s, isNear ? 3.3 : -3)) {
      houses.push({ ...beside(s, isNear ? 3 : -3.1), scale: 0.95 + seed * 0.35 });
      continue;
    }
    if (houses.some((house) => Math.hypot(house.x - spot.x, house.z - spot.z) < 1.15) || !isFree(s, side)) continue;
    if (seed < (isNear ? 0.45 : 0.18)) continue;
    const progress = s / ROAD_LENGTH;
    const kind = s < 9 ? ['palm', 'pine'][index % 2] : (progress < 0.33 ? ['pine', 'cypress', 'round'] : progress < 0.62 ? ['cypress', 'round', 'round'] : ['fir', 'round', 'fir'])[index % 3];
    planted[kind].push({ ...spot, scale: (isNear ? 0.62 : 0.85) + random(index + 80) * (isNear ? 0.25 : 0.5), tone: leafTone(index) });
  }
  // Quelques arbres sur les collines, plus petits.
  hills.forEach(({ s, scale: [long, tall, wide], size }, hill) => range(4, (index) => {
    const [along, across] = [(random(hill * 9 + index) - 0.5) * 1.3, (random(hill * 5 + index + 0.3) - 0.35) * 0.9];
    const height = Math.sqrt(Math.max(0, 1 - along ** 2 - across ** 2));
    planted[s / ROAD_LENGTH < 0.5 ? ['cypress', 'round'][index % 2] : 'fir'].push({
      ...beside(s + along * long, -(4.75 - size * 0.7) + across * wide), s, y: height * tall - 0.12, scale: 0.36 + random(index + hill) * 0.22, tone: leafTone(index + hill * 4),
    });
  }));
  Object.entries(planted).forEach(([kind, places]) => {
    if (!places.length) return;
    const { leaves, wood } = kind === 'palm' ? palm() : TREES[kind];
    places.sort((one, other) => one.s - other.s);
    world.add(
      ...scatterInParts(merge([leaves]), materials.clay, places),
      ...scatterInParts(merge([wood]), materials.wood, places.map(({ tone, ...place }) => place))
    );
  });

  // Champs en rangs sur leur parcelle, côté caméra comme au loin.
  const plots = FIELDS.map(([s, side]) => ({ ...beside(s, side), y: 0.005 }));
  const crops = plots.flatMap(({ x, z, turn }, field) => range(4, (row) => range(12, (index) => {
    const [along, across] = [(index - 5.5) * 0.25, (row - 1.5) * 0.32];
    return {
      x: x + along * Math.cos(turn) + across * Math.sin(turn), z: z - along * Math.sin(turn) + across * Math.cos(turn), y: 0.02,
      scale: 0.2 + random(index * 7 + row + field) * 0.07, tone: field % 2 ? '#c4b3bd' : '#d9cdd4',
    };
  })).flat());

  // Voiliers au large.
  const boats = [[3.5, -7.6], [8, -8.9], [12.5, -7.2], [15.5, -9.4]].map(([s, side], index) => ({ ...beside(s, side), y: -0.53, turn: index * 1.3 + 0.4, scale: 0.8 + random(index) * 0.4 }));
  world.add(
    scatter(new SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), materials.land, hills),
    scatter(box(3.3, 0.03, 1.5, 0.014, 1), materials.soil, plots, { cast: false }),
    ...FIELDS.map((_, field) => scatter(new SphereGeometry(0.5, 8, 5), materials.clay, crops.slice(field * CROPS, (field + 1) * CROPS))),
    ...scatterAll(materials, house(), houses),
    ...scatterAll(materials, {
      wood: [at(new SphereGeometry(0.5, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), [0, 0.12, 0], [0, 0, 0], [1, 0.32, 0.34])],
      light: [
        at(profile([[0, 0, 0.02], [0.42, 0, 0.02], [0, 1.05, 0.03]], 0.03, 0.01, 1), [0.03, 0.2, 0]),
        at(profile([[0, 0, 0.02], [-0.3, 0, 0.02], [0, 0.85, 0.03]], 0.03, 0.01, 1), [-0.03, 0.2, 0]),
      ],
    }, boats),
    ...createCity(materials),
    createLandmarks(materials)
  );
  return world;
};
