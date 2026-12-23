// src/scene3d/models.js
// Véhicules et décor : des formes simples, aux arêtes arrondies. Repère local : l'avant est vers +x, le sol à y = 0.
import {
  CapsuleGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, Shape, SphereGeometry, TorusGeometry, Vector2
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const mesh = (geometry, material, [x, y, z] = [0, 0, 0], { cast = true, receive = false } = {}) => {
  const object = new Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = cast;
  object.receiveShadow = receive;
  return object;
};

const group = (...children) => {
  const object = new Group();
  object.add(...children);
  return object;
};

// Profil fermé et arrondi, donné par ses sommets et le rayon de chaque angle, puis épaissi.
const profile = (points, depth, bevel) => {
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
    depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 10,
  });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  return geometry;
};

const wheels = (materials, places, radius, width) => {
  const tire = new CylinderGeometry(radius, radius, width, 28).rotateX(Math.PI / 2);
  const hub = new CylinderGeometry(radius * 0.48, radius * 0.48, width + 0.02, 24).rotateX(Math.PI / 2);
  return places.flatMap(([x, z]) => [mesh(tire, materials.dark, [x, radius, z]), mesh(hub, materials.light, [x, radius, z])]);
};

const createCar = (materials) => {
  const body = profile([[0, 0.17, 0.12], [2.1, 0.17, 0.12], [2.12, 0.5, 0.2], [1.62, 0.6, 0.3], [0.1, 0.62, 0.2]], 0.98, 0.12);
  const cabin = profile([[0.22, 0.5, 0.1], [1.66, 0.5, 0.1], [1.2, 1, 0.24], [0.5, 1.02, 0.24]], 0.84, 0.12);
  const roof = profile([[0.5, 0.93, 0.04], [1.2, 0.92, 0.04], [1.13, 1.05, 0.08], [0.58, 1.06, 0.08]], 0.72, 0.05);
  return group(
    mesh(body, materials.vehicle),
    mesh(cabin, materials.glass),
    mesh(roof, materials.vehicle),
    ...wheels(materials, [[0.47, 0.42], [1.62, 0.42], [0.47, -0.42], [1.62, -0.42]], 0.23, 0.2)
  );
};

// Rame articulée : chaque voiture est placée à part sur la courbe.
const createTrainCar = (materials, isHead) => {
  const length = 2.3;
  const parts = [mesh(new RoundedBoxGeometry(length - 0.06, 0.92, 0.86, 5, 0.2), materials.vehicle, [length / 2, 0.62, 0])];
  if (isHead) {
    const nose = new SphereGeometry(0.46, 32, 20);
    nose.scale(2.7, 1, 0.93);
    parts.push(mesh(nose, materials.vehicle, [length - 0.12, 0.6, 0]));
    const visor = new SphereGeometry(0.3, 24, 16);
    visor.scale(1.5, 0.6, 1);
    parts.push(mesh(visor, materials.glass, [length + 0.42, 0.84, 0]));
  }
  parts.push(mesh(new RoundedBoxGeometry(length - 0.5, 0.24, 0.885, 3, 0.1), materials.glass, [length / 2 - 0.02, 0.78, 0]));
  return group(...parts);
};

const createPlane = (materials) => {
  const fuselage = new CapsuleGeometry(0.34, 2.5, 10, 28).rotateZ(-Math.PI / 2);
  const wing = profile([[0, 0, 0.12], [0.72, 0, 0.12], [-0.12, 2.3, 0.14], [-0.5, 2.3, 0.14]], 0.09, 0.04).rotateX(Math.PI / 2);
  const tail = profile([[0, 0, 0.06], [0.42, 0, 0.06], [-0.02, 0.85, 0.09], [-0.26, 0.85, 0.09]], 0.08, 0.035);
  const place = (geometry, position, scale = [1, 1, 1]) => {
    const part = mesh(geometry, materials.vehicle, position);
    part.scale.set(...scale);
    return part;
  };
  const windows = new RoundedBoxGeometry(1.9, 0.11, 0.69, 3, 0.05);
  return group(
    place(fuselage, [1.6, 0, 0]),
    place(wing, [1.35, -0.08, 0.15]),
    place(wing, [1.35, -0.08, -0.15], [1, 1, -1]),
    place(tail, [0.12, 0.2, 0]),
    place(wing, [0.05, 0.1, 0.1], [0.5, 1, 0.42]),
    place(wing, [0.05, 0.1, -0.1], [0.5, 1, -0.42]),
    mesh(windows, materials.glass, [1.7, 0.1, 0])
  );
};

const tube = (from, to, radius) => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy);
  return new CapsuleGeometry(radius, length, 6, 14)
    .rotateZ(Math.atan2(dy, dx) - Math.PI / 2)
    .translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0);
};

const createBike = (materials) => {
  const wheel = new TorusGeometry(0.34, 0.045, 12, 40);
  const head = mesh(new SphereGeometry(0.17, 24, 18), materials.light, [0.98, 1.68, 0]);
  const helmet = mesh(new SphereGeometry(0.2, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), materials.vehicle, [0.97, 1.7, 0]);
  return group(
    mesh(wheel, materials.dark, [0.34, 0.38, 0]),
    mesh(wheel, materials.dark, [1.36, 0.38, 0]),
    ...[
      [[0.34, 0.38], [0.6, 0.8], 0.035], [[0.6, 0.8], [1.2, 0.84], 0.035], [[1.2, 0.84], [1.36, 0.38], 0.035],
      [[0.76, 0.36], [0.6, 0.8], 0.035], [[0.76, 0.36], [1.2, 0.84], 0.035],
    ].map(([from, to, radius]) => mesh(tube(from, to, radius), materials.vehicle)),
    mesh(tube([0.58, 0.98], [0.92, 1.42], 0.15), materials.vehicle),
    mesh(tube([0.9, 1.36], [1.24, 1.02], 0.06), materials.vehicle),
    mesh(tube([0.62, 0.92], [0.98, 0.72], 0.085), materials.light),
    mesh(tube([0.98, 0.72], [0.8, 0.34], 0.07), materials.light),
    head,
    helmet
  );
};

// parts : [{ object, offset }], offset étant la distance entre l'arrière du véhicule et celui de la pièce.
export const createVehicles = (materials) => ({
  DRIVING: { parts: [{ object: createCar(materials), offset: 0 }], lift: 0 },
  TRAIN: {
    parts: [0, 1, 2].map((index) => ({ object: createTrainCar(materials, index === 2), offset: index * 2.3 })),
    lift: 0,
  },
  PLANE: { parts: [{ object: createPlane(materials), offset: 0 }], lift: 3 },
  BICYCLING: { parts: [{ object: createBike(materials), offset: 0 }], lift: 0 },
});

// Arbre en goutte, d'une seule pièce lisse.
export const treeGeometry = () => {
  const outline = Array.from({ length: 25 }, (_, index) => {
    const t = index / 24;
    return new Vector2(Math.sin(Math.PI * t ** 0.72) * 0.42 * (1 - t * 0.28) + 0.0001, 0.18 + t * 1.5);
  });
  return new LatheGeometry(outline, 28);
};

export const trunkGeometry = () => new CylinderGeometry(0.05, 0.06, 0.3, 12).translate(0, 0.12, 0);

export const pinGeometry = () => {
  const outline = Array.from({ length: 33 }, (_, index) => {
    const t = index / 32;
    const radius = t < 0.6 ? 0.46 * Math.sin((t / 0.6) * (Math.PI / 2)) ** 1.5 : 0.46 * Math.cos(((t - 0.6) / 0.4) * (Math.PI / 2));
    return new Vector2(radius + 0.0001, t * 1.45);
  });
  return new LatheGeometry(outline, 40);
};

// Toit à deux pans, faîtage adouci, pour une maison de 1 sur 1.
export const roofGeometry = () => profile([[-0.58, 0, 0.05], [0.58, 0, 0.05], [0, 0.62, 0.14]], 1.14, 0.05);

// Cylindre aux bords doux, posé sur le sol.
export const cylinder = (radius, height, bevel = 0.12) => {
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
  return new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 64);
};
