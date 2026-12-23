// src/scene3d/curves.js
// Géométrie de la route et de la trace, sans dépendance : des nombres en entrée, des nombres en sortie.

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const lerp = (from, to, t) => from + (to - from) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const span = (value, start, end) => clamp((value - start) / (end - start));

export const TRIP_KM = 470; // distance d'exemple Nice – Lyon, par la route

// Villes étapes : [nom, latitude, longitude]. Le tracé suit la vraie forme du trajet, vu d'en haut.
const TOWNS = [
  ['Nice', 43.7, 7.26], ['Cannes', 43.56, 7.0], ['Fréjus', 43.45, 6.72], ['Brignoles', 43.41, 6.06], ['Aix', 43.54, 5.45],
  ['Avignon', 43.95, 4.84], ['Montélimar', 44.56, 4.74], ['Valence', 44.93, 4.9], ['Vienne', 45.52, 4.86], ['Lyon', 45.8, 4.84],
];
const KM_PER_CASE = 5.4;
const toPlane = ([, latitude, longitude]) => [
  ((longitude - 5.85) * 111 * Math.cos((44.6 * Math.PI) / 180)) / KM_PER_CASE,
  (-(latitude - 44.6) * 111) / KM_PER_CASE,
];

const catmull = (a, b, c, d, t) => 0.5 * (
  2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t
);

// Courbe passant par les villes, rééchantillonnée à pas constant : [x, z] en fonction de la distance.
const buildRoad = (count) => {
  const points = TOWNS.map(toPlane);
  const dense = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const [a, b, c, d] = [index - 1, index, index + 1, index + 2].map((at) => points[clamp(at, 0, points.length - 1)]);
    for (let step = 0; step < 60; step += 1) dense.push([0, 1].map((axis) => catmull(a[axis], b[axis], c[axis], d[axis], step / 60)));
  }
  dense.push(points.at(-1));
  // Deux passes de lissage : des virages amples, sans angle.
  for (let pass = 0; pass < 260; pass += 1) {
    for (let index = 1; index < dense.length - 1; index += 1) {
      for (let axis = 0; axis < 2; axis += 1) {
        dense[index][axis] += ((dense[index - 1][axis] + dense[index + 1][axis]) / 2 - dense[index][axis]) * 0.5;
      }
    }
  }
  const lengths = [0];
  for (let index = 1; index < dense.length; index += 1) {
    lengths.push(lengths[index - 1] + Math.hypot(dense[index][0] - dense[index - 1][0], dense[index][1] - dense[index - 1][1]));
  }
  const total = lengths.at(-1);
  const samples = new Float32Array(count * 2);
  let cursor = 0;
  for (let index = 0; index < count; index += 1) {
    const target = (index / (count - 1)) * total;
    while (cursor < lengths.length - 2 && lengths[cursor + 1] < target) cursor += 1;
    const t = clamp((target - lengths[cursor]) / (lengths[cursor + 1] - lengths[cursor] || 1));
    samples[index * 2] = lerp(dense[cursor][0], dense[cursor + 1][0], t);
    samples[index * 2 + 1] = lerp(dense[cursor][1], dense[cursor + 1][1], t);
  }
  return { samples, total };
};

const SAMPLES = 1200;
const road = buildRoad(SAMPLES);
export const ROAD_LENGTH = road.total;
export const ROAD_START = 1.4; // la trace commence juste après le bord de la terre

// Point et direction sur la route, à une distance s du départ. Au-delà des bouts, la route continue tout droit.
export const roadAt = (s) => {
  const place = clamp(s / ROAD_LENGTH) * (SAMPLES - 1);
  const index = Math.min(SAMPLES - 2, Math.floor(place));
  const t = place - index;
  const { samples } = road;
  const read = (at, axis) => samples[clamp(at, 0, SAMPLES - 1) * 2 + axis];
  const tangent = (at) => {
    const [dx, dz] = [read(at + 3, 0) - read(at - 3, 0), read(at + 3, 1) - read(at - 3, 1)];
    const length = Math.hypot(dx, dz) || 1;
    return [dx / length, dz / length];
  };
  const [before, after] = [tangent(index), tangent(index + 1)];
  const [dx, dz] = [lerp(before[0], after[0], t), lerp(before[1], after[1], t)];
  const beyond = s < 0 ? s : Math.max(0, s - ROAD_LENGTH);
  return { x: lerp(read(index, 0), read(index + 1, 0), t) + dx * beyond, z: lerp(read(index, 1), read(index + 1, 1), t) + dz * beyond, dx, dz };
};

// Position des villes nommées à l'écran, en distance sur la route.
export const STOPS = ['Nice', 'Fréjus', 'Aix', 'Avignon', 'Valence', 'Lyon'].map((name) => {
  const [x, z] = toPlane(TOWNS.find(([town]) => town === name));
  let best = { s: 0, gap: Infinity };
  for (let index = 0; index < SAMPLES; index += 1) {
    const gap = Math.hypot(road.samples[index * 2] - x, road.samples[index * 2 + 1] - z);
    if (gap < best.gap) best = { s: (index / (SAMPLES - 1)) * ROAD_LENGTH, gap };
  }
  return { name, s: best.s };
});

// Contour d'un rectangle arrondi posé sur le sol : [de côté, en hauteur, normale de côté, normale en hauteur].
export const roundedSection = (width, height, radius, steps = 4) => {
  const r = Math.min(radius, width / 2, height / 2);
  const corners = [[width / 2 - r, r, -90], [width / 2 - r, height - r, 0], [r - width / 2, height - r, 90], [r - width / 2, r, 180]];
  return corners.flatMap(([cx, cy, start]) => Array.from({ length: steps + 1 }, (_, index) => {
    const angle = ((start + (index / steps) * 90) * Math.PI) / 180;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, Math.cos(angle), Math.sin(angle)];
  }));
};

// Contours de même largeur, un par hauteur : ils servent d'une image à l'autre.
export const createSections = (width, radius, steps = 4) => {
  const sections = new Map();
  return (tall) => {
    const key = Math.round(tall * 200);
    if (!sections.has(key)) {
      const height = Math.max(0.005, key / 200);
      sections.set(key, { points: roundedSection(width, height, radius, steps), middle: height / 2 });
    }
    return sections.get(key);
  };
};

// Ruban : un contour promené le long d'un chemin. frameAt(index) donne le centre et la direction de chaque anneau,
// et au besoin sa pente (slope) et son élargissement (wide).
// Deux anneaux de plus à chaque bout ferment le ruban avec une face bien droite.
const CAP = 2;

export const createRibbon = (rings, sectionSize) => {
  const total = rings + CAP * 2;
  const vertices = total * sectionSize;
  const indices = new Uint32Array((total - 1) * sectionSize * 6);
  let cursor = 0;
  for (let ring = 0; ring < total - 1; ring += 1) {
    for (let side = 0; side < sectionSize; side += 1) {
      const next = (side + 1) % sectionSize;
      const [a, b, c, d] = [ring * sectionSize + side, ring * sectionSize + next, (ring + 1) * sectionSize + side, (ring + 1) * sectionSize + next];
      indices.set([a, c, b, b, c, d], cursor);
      cursor += 6;
    }
  }
  return { rings, sectionSize, positions: new Float32Array(vertices * 3), normals: new Float32Array(vertices * 3), indices };
};

// sectionAt : le contour de chaque anneau, ou un seul contour pour tout le ruban.
export const fillRibbon = (ribbon, sectionAt, frameAt) => {
  const { rings, sectionSize, positions, normals } = ribbon;
  // facing : 0 sur la longueur, -1 pour la face de départ, 1 pour celle d'arrivée.
  const write = (row, side, { x, y, z, dx, dz, slope = 0, wide = 1 }, [across, up, normalSide, normalUp], middle, facing, isCenter) => {
    const [rx, rz] = [-dz, dx]; // la droite du sens de marche
    const at = (row * sectionSize + side) * 3;
    const reach = isCenter ? 0 : across * wide;
    // Le dessus suit la pente : sa normale part en arrière quand ça monte.
    const lean = normalUp > 0 ? normalUp / Math.hypot(1, slope) : normalUp;
    const back = normalUp > 0 ? -lean * slope : 0;
    positions[at] = x + rx * reach;
    positions[at + 1] = y + (isCenter ? middle : up);
    positions[at + 2] = z + rz * reach;
    normals[at] = facing ? dx * facing : rx * normalSide + dx * back;
    normals[at + 1] = facing ? 0 : lean;
    normals[at + 2] = facing ? dz * facing : rz * normalSide + dz * back;
  };
  for (let ring = 0; ring < rings; ring += 1) {
    const frame = frameAt(ring);
    const { points, middle } = typeof sectionAt === 'function' ? sectionAt(ring) : sectionAt;
    points.forEach((point, side) => {
      write(ring + CAP, side, frame, point, middle, 0, false);
      if (ring === 0) [true, false].forEach((isCenter, row) => write(row, side, frame, point, middle, -1, isCenter));
      if (ring === rings - 1) [false, true].forEach((isCenter, row) => write(rings + CAP + row, side, frame, point, middle, 1, isCenter));
    });
  }
};

// La trace qui se déplie : chaque anneau tourne vers la droite, puis on repart de proche en proche. La courbe reste lisse, sans pli.
// to : distance où finit la trace. length : sa longueur une fois droite, centrée sur 0.
export const createUnfolding = (rings, { to = ROAD_LENGTH, length = 40 } = {}) => {
  const step = (to - ROAD_START) / (rings - 1);
  const headings = new Float32Array(rings);
  const center = [0, 0];
  for (let ring = 0; ring < rings; ring += 1) {
    const { x, z, dx, dz } = roadAt(ROAD_START + ring * step);
    const angle = Math.atan2(dz, dx);
    const bend = ring ? angle - headings[ring - 1] : 0;
    headings[ring] = ring ? headings[ring - 1] + Math.atan2(Math.sin(bend), Math.cos(bend)) : angle;
    center[0] += x / rings;
    center[1] += z / rings;
  }
  // Tout le monde tourne dans le même sens, par le plus court chemin.
  const straight = Math.round(headings[Math.floor(rings / 2)] / (Math.PI * 2)) * Math.PI * 2;
  const frames = Array.from({ length: rings }, () => ({ x: 0, y: 0, z: 0, dx: 1, dz: 0 }));

  // t va de 0 (à plat sur la route) à 1 (toute droite, posée à la hauteur base). riseAt(s) : altitude de la trace, pour l'avion.
  const unfold = ({ t, ground, base, riseAt = () => 0 }) => {
    const pace = lerp(step, length / (rings - 1), t);
    let [x, z, sumX, sumZ] = [0, 0, 0, 0];
    frames.forEach((frame, ring) => {
      const heading = lerp(headings[ring], straight, t);
      Object.assign(frame, { dx: Math.cos(heading), dz: Math.sin(heading) });
      if (ring) {
        const before = frames[ring - 1];
        x += ((before.dx + frame.dx) / 2) * pace;
        z += ((before.dz + frame.dz) / 2) * pace;
      }
      Object.assign(frame, { x, z, y: lerp(ground + riseAt(ROAD_START + ring * step), base, smooth(t)) });
      sumX += x / rings;
      sumZ += z / rings;
    });
    const [moveX, moveZ] = [lerp(center[0], 0, smooth(t)) - sumX, lerp(center[1], 0, smooth(t)) - sumZ];
    frames.forEach((frame) => {
      frame.x += moveX;
      frame.z += moveZ;
    });
    return frames;
  };
  return { unfold };
};
