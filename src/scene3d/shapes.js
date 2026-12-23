// src/scene3d/shapes.js
// Outils de forme : volumes galbés, profils arrondis, et réunion des pièces d'un objet par matière.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CylinderGeometry, DynamicDrawUsage, Euler, ExtrudeGeometry, Float32BufferAttribute, Group,
  LatheGeometry, Matrix4, Mesh, Quaternion, Shape, Vector2, Vector3
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp } from './curves';

export const mesh = (geometry, material, [x, y, z] = [0, 0, 0], { cast = true, receive = false } = {}) => {
  const object = new Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = cast;
  object.receiveShadow = receive;
  return object;
};

// Un ruban de curves.js, en géométrie que l'on peut réécrire à chaque image.
export const toGeometry = ({ positions, normals, indices }) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3).setUsage(DynamicDrawUsage));
  geometry.setIndex(new BufferAttribute(indices, 1));
  return geometry;
};

export const group = (...children) => {
  const object = new Group();
  if (children.length) object.add(...children);
  return object;
};

// Pièce posée : une géométrie, sa position, sa rotation, son échelle.
export const at = (geometry, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) => {
  const placed = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(
    new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz))
  );
  // Une pièce en miroir a ses faces à l'envers : on inverse deux sommets de chaque triangle.
  if (sx * sy * sz < 0) {
    Object.values(placed.attributes).forEach(({ array, itemSize }) => {
      for (let corner = 0; corner < array.length; corner += itemSize * 3) {
        for (let axis = 0; axis < itemSize; axis += 1) {
          const [first, second] = [corner + itemSize + axis, corner + itemSize * 2 + axis];
          [array[first], array[second]] = [array[second], array[first]];
        }
      }
    });
  }
  return placed;
};

export const merge = (geometries) => {
  const plain = geometries.flat(Infinity).map((geometry) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    flat.deleteAttribute('uv');
    return flat;
  });
  return mergeGeometries(plain);
};

// Un objet fait de beaucoup de pièces, mais d'un seul maillage par matière : { vehicle: [géométries], glass: [...] }.
export const assemble = (materials, parts, options) => group(
  ...Object.entries(parts).map(([name, geometries]) => mesh(merge(geometries), materials[name], [0, 0, 0], options))
);

// Boîte aux arêtes douces. À segments = 1, pour les tout petits objets : arêtes vives, dix fois moins de triangles.
export const box = (width, height, depth, radius = 0.04, segments = 2) => (
  segments === 1 ? new BoxGeometry(width, height, depth) : new RoundedBoxGeometry(width, height, depth, segments, radius)
);

// Les deux côtés d'un véhicule : la même pièce à droite et à gauche.
export const both = (create) => [1, -1].map((side) => create(side));

// Profil fermé et arrondi, donné par ses sommets et le rayon de chaque angle, puis épaissi.
export const profile = (points, depth, bevel, segments = 4) => {
  const shape = new Shape();
  points.forEach(([x, y, radius], index) => {
    const [px, py] = points[(index + points.length - 1) % points.length];
    const [nx, ny] = points[(index + 1) % points.length];
    const before = Math.hypot(px - x, py - y);
    const after = Math.hypot(nx - x, ny - y);
    const start = [x + ((px - x) / before) * radius, y + ((py - y) / before) * radius];
    const end = [x + ((nx - x) / after) * radius, y + ((ny - y) / after) * radius];
    if (index === 0) shape.moveTo(...start);
    else shape.lineTo(...start);
    shape.quadraticCurveTo(x, y, ...end);
  });
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: segments, curveSegments: 8,
  });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  return geometry;
};

export const tube = (from, to, radius, sides = 10) => {
  const [start, end] = [from, to].map(([x, y, z = 0]) => new Vector3(x, y, z));
  const direction = end.clone().sub(start);
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize());
  return new CapsuleGeometry(radius, direction.length(), 4, sides)
    .applyMatrix4(new Matrix4().compose(start.add(end).multiplyScalar(0.5), turn, new Vector3(1, 1, 1)));
};

export const disc = (radius, width, sides = 28) => new CylinderGeometry(radius, radius, width, sides).rotateX(Math.PI / 2);

// Interpolation lisse entre des stations, sans jamais dépasser leurs valeurs.
const createTrack = (places, values) => {
  const slopes = places.slice(1).map((place, index) => (values[index + 1] - values[index]) / (place - places[index]));
  const tangents = places.map((_, index) => {
    const [before, after] = [slopes[index - 1] ?? slopes[index], slopes[index] ?? slopes[index - 1]];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return (index, t) => {
    const length = places[index + 1] - places[index];
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * values[index] + (t3 - 2 * t2 + t) * length * tangents[index]
      + (3 * t2 - 2 * t3) * values[index + 1] + (t3 - t2) * length * tangents[index + 1];
  };
};

/**
 * Volume galbé le long de x, donné par ses coupes : [x, largeur, bas, haut].
 * power : 2 pour une coupe ronde, 4 et plus pour une coupe carrée aux coins doux. top : largeur du haut par rapport au bas.
 * count : nombre total de coupes, réparties entre les stations. Deux volumes de même count et sides se transforment l'un en l'autre.
 */
export const loft = (stations, { power = 4, top = 1, sides = 36, steps = 6, count } = {}) => {
  const places = stations.map(([x]) => x);
  const tracks = [1, 2, 3].map((axis) => createTrack(places, stations.map((station) => station[axis])));
  const rings = [];
  if (count) {
    for (let ring = 0; ring < count - 1; ring += 1) {
      const place = (ring / (count - 1)) * (stations.length - 1);
      rings.push([Math.floor(place), place % 1]);
    }
  } else {
    for (let index = 0; index < stations.length - 1; index += 1) {
      for (let step = 0; step < steps; step += 1) rings.push([index, step / steps]);
    }
  }
  rings.push([stations.length - 2, 1]);
  const positions = [];
  const indices = [];
  const soft = (value) => Math.sign(value) * Math.abs(value) ** (2 / power);
  rings.forEach(([index, t], ring) => {
    const x = places[index] + (places[index + 1] - places[index]) * t;
    const [width, low, high] = tracks.map((track) => track(index, t));
    for (let side = 0; side < sides; side += 1) {
      const angle = ((side + 0.5) / sides) * Math.PI * 2;
      const up = soft(Math.sin(angle));
      const narrow = 1 + (top - 1) * clamp((up + 1) / 2);
      positions.push(x, (low + high) / 2 + (up * (high - low)) / 2, (soft(Math.cos(angle)) * width * narrow) / 2);
      if (ring === 0) continue;
      const next = (side + 1) % sides;
      const [a, b, c, d] = [(ring - 1) * sides + side, (ring - 1) * sides + next, ring * sides + side, ring * sides + next];
      indices.push(a, c, b, b, c, d);
    }
  });
  // Un point au centre ferme chaque bout.
  [0, rings.length - 1].forEach((ring) => {
    const center = positions.length / 3;
    const station = ring === 0 ? stations[0] : stations.at(-1);
    positions.push(station[0], (station[2] + station[3]) / 2, 0);
    for (let side = 0; side < sides; side += 1) {
      const [a, b] = [ring * sides + side, ring * sides + ((side + 1) % sides)];
      indices.push(...(ring === 0 ? [center, a, b] : [center, b, a]));
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

export const lathe = (points, sides = 28) => new LatheGeometry(points.map(([x, y]) => new Vector2(Math.max(1e-4, x), y)), sides);

// Cylindre aux bords doux, posé sur le sol.
export const cylinder = (radius, height, bevel = 0.12, sides = 64) => {
  const points = [[0, 0], [radius - bevel, 0]];
  for (let step = 1; step <= 5; step += 1) {
    const angle = (step / 5) * (Math.PI / 2);
    points.push([radius - bevel + Math.sin(angle) * bevel, bevel - Math.cos(angle) * bevel]);
  }
  for (let step = 0; step <= 5; step += 1) {
    const angle = (step / 5) * (Math.PI / 2);
    points.push([radius - bevel + Math.cos(angle) * bevel, height - bevel + Math.sin(angle) * bevel]);
  }
  points.push([0, height]);
  return lathe(points, sides);
};
