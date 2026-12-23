// src/scene3d/vehicles.js
// Un véhicule par mode de transport. Repère local : l'avant est vers +x, le sol à y = 0, l'arrière à x = 0.
import { CapsuleGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { assemble, at, both, box, disc, group, lathe, loft, merge, mesh, profile, tube } from './shapes';

const HALF_TURN = Math.PI / 2;
const TURN = Math.PI * 2;

// Toutes les coques ont le même nombre de points : c'est ce qui permet de passer de l'une à l'autre.
const createHull = (stations, options, { turn = 0, move = [0, 0] } = {}) => (
  loft(stations, { ...options, sides: 40, count: 54 }).rotateZ(turn).translate(move[0], move[1], 0)
);

// Roue avec pneu arrondi, jante à branches et moyeu : elle tourne vraiment.
const createWheel = (materials, radius, width, spokes = 5) => {
  const half = width / 2;
  const tire = lathe([
    [radius * 0.62, -half], [radius * 0.86, -half], [radius * 0.97, -half * 0.75], [radius, -half * 0.35],
    [radius, half * 0.35], [radius * 0.97, half * 0.75], [radius * 0.86, half], [radius * 0.62, half],
  ]).rotateX(HALF_TURN);
  const rim = lathe([
    [radius * 0.66, -half * 0.9], [radius * 0.6, -half * 0.9], [radius * 0.56, -half * 0.3], [radius * 0.56, half * 0.3],
    [radius * 0.6, half * 0.9], [radius * 0.66, half * 0.9],
  ]).rotateX(HALF_TURN);
  const arms = Array.from({ length: spokes }, (_, index) => at(
    box(radius * 0.62, radius * 0.15, width * 0.9, 0.012, 1).translate(radius * 0.3, 0, 0), [0, 0, 0], [0, 0, (index / spokes) * TURN]
  ));
  return assemble(materials, { dark: [tire], light: [rim, ...arms, disc(radius * 0.17, width * 1.02, 14)] });
};

// Pose les roues et renvoie de quoi les faire tourner.
const addWheels = (body, materials, places, radius, width, spokes) => {
  const wheels = places.map(([x, z]) => {
    const wheel = createWheel(materials, radius, width, spokes);
    wheel.position.set(x, radius, z);
    body.add(wheel);
    return wheel;
  });
  return (distance) => wheels.forEach((wheel) => { wheel.rotation.z = -distance / radius; });
};

const arch = (x, radius, width) => new CylinderGeometry(radius, radius, width, 26, 1, false, 0, Math.PI)
  .rotateX(HALF_TURN).rotateZ(HALF_TURN).translate(x, radius * 0.8, 0);

const createCar = (materials) => {
  const width = 0.98;
  const hull = createHull([
    [0, 0.72, 0.3, 0.5], [0.03, 0.84, 0.22, 0.6], [0.14, 0.94, 0.17, 0.66], [0.6, width, 0.15, 0.665], [1.3, width, 0.15, 0.645],
    [1.7, 0.96, 0.15, 0.6], [2.02, 0.88, 0.17, 0.52], [2.13, 0.74, 0.22, 0.44], [2.16, 0.6, 0.27, 0.39],
  ], { power: 4.6, top: 0.9 });
  const cabin = [
    [0.1, 0.72, 0.58, 0.63], [0.24, 0.8, 0.56, 0.78], [0.46, 0.84, 0.56, 0.925], [0.76, 0.85, 0.56, 0.965], [1.04, 0.84, 0.56, 0.93],
    [1.32, 0.82, 0.56, 0.8], [1.66, 0.78, 0.54, 0.6],
  ];
  const glass = loft(cabin, { power: 5, top: 0.74, sides: 40 });
  const roof = loft([
    [0.3, 0.5, 0.82, 0.865], [0.4, 0.64, 0.86, 0.925], [0.76, 0.67, 0.9, 0.985], [0.99, 0.65, 0.89, 0.963], [1.1, 0.52, 0.865, 0.912],
  ], { power: 3.4, top: 0.9, sides: 32 });
  const pillars = both((side) => [
    tube([1.62, 0.6, side * 0.36], [1.07, 0.915, side * 0.3], 0.021),
    tube([0.84, 0.62, side * 0.41], [0.81, 0.93, side * 0.315], 0.022),
    tube([0.17, 0.65, side * 0.37], [0.4, 0.895, side * 0.3], 0.034),
  ]);
  const body = assemble(materials, {
    vehicle: [roof, pillars, both((side) => [
      at(box(0.13, 0.085, 0.1, 0.035), [1.35, 0.7, side * 0.5]), // rétroviseurs
    ])],
    glass: [glass],
    dark: [
      ...[0.48, 1.68].map((x) => arch(x, 0.272, 0.942)),
      at(box(0.05, 0.07, 0.5, 0.02), [2.125, 0.27, 0]), // calandre
      ...both((side) => [
        at(box(0.012, 0.3, 0.004, 0.001, 1), [0.86, 0.46, side * (width / 2 - 0.014)]), // portes
        at(box(0.012, 0.28, 0.004, 0.001, 1), [1.38, 0.45, side * (width / 2 - 0.014)]),
      ]),
    ],
    metal: [
      ...both((side) => [0.76, 1.24].map((x) => at(box(0.12, 0.022, 0.02, 0.009, 1), [x, 0.55, side * (width / 2 - 0.02)]))),
      at(box(0.012, 0.08, 0.26, 0.005, 1), [-0.004, 0.36, 0]),
    ],
    lamp: both((side) => [
      at(box(0.16, 0.055, 0.17, 0.025), [2.03, 0.435, side * 0.29], [0, side * 0.5, -0.24]),
      at(box(0.03, 0.05, 0.2, 0.014), [0.028, 0.5, side * 0.28], [0, side * -0.22, 0]),
    ]),
  });
  const spin = addWheels(body, materials, [[0.48, 0.402], [1.68, 0.402], [0.48, -0.402], [1.68, -0.402]], 0.235, 0.19);
  return { hull, details: body, animate: spin };
};

const SKIRT = 0.2; // bas de caisse des trains

const createTrainCar = (materials, { isHead, hasPantograph }) => {
  const length = isHead ? 3 : 2.3;
  const flat = isHead ? 1.45 : length;
  const width = 0.94;
  const top = 1.2;
  const nose = [
    [1.85, 0.93, SKIRT, 1.17], [2.2, 0.88, SKIRT, 1.02], [2.5, 0.78, SKIRT + 0.01, 0.8], [2.75, 0.62, SKIRT + 0.03, 0.62],
    [2.92, 0.42, SKIRT + 0.07, 0.5], [length, 0.16, SKIRT + 0.13, 0.4],
  ];
  const stations = isHead
    ? [[0.03, width, SKIRT, top], [flat, width, SKIRT, top], ...nose]
    : [[0.03, width, SKIRT, top], [length / 2, width, SKIRT, top], [length - 0.03, width, SKIRT, top]];
  const windows = Array.from({ length: isHead ? 3 : 6 }, (_, index) => 0.32 + index * 0.33);
  const hull = createHull(stations, { power: 5.5, top: 0.86 });
  const parts = {
    light: [
      // Filet clair sur toute la longueur, juste au-dessus des bogies.
      ...both((side) => at(box(flat - 0.1, 0.05, 0.02, 0.008, 1), [flat / 2 + 0.02, 0.4, side * (width / 2 - 0.008)])),
    ],
    glass: both((side) => windows.map((x) => at(box(0.25, 0.2, 0.03, 0.03), [x, 0.83, side * (width / 2 - 0.03)], [side * -0.09, 0, 0]))),
    dark: [
      at(box(flat - 0.1, 0.16, 0.6, 0.04), [flat / 2, 0.17, 0]),
      ...[0.45, flat - (isHead ? 0 : 0.45)].flatMap((x) => [-0.17, 0.17].map((gap) => at(disc(0.12, 0.74, 20), [x + gap, 0.12, 0]))),
      ...(isHead ? [] : [at(box(0.1, 0.8, 0.7, 0.03), [length, 0.68, 0])]), // soufflet
      ...both((side) => at(box(0.012, 0.62, 0.006, 0.002, 1), [isHead ? 1.36 : 0.15, 0.68, side * (width / 2 - 0.013)])),
    ],
  };
  if (isHead) {
    parts.glass.push(loft([
      [1.86, 0.5, 1.0, 1.172], [1.98, 0.62, 0.95, 1.14], [2.2, 0.6, 0.88, 1.035], [2.36, 0.46, 0.84, 0.93],
    ], { power: 3.4, top: 0.8, sides: 28 }));
    parts.lamp = both((side) => at(box(0.2, 0.035, 0.1, 0.016), [2.74, 0.45, side * 0.27], [0, side * 0.62, -0.5]));
  }
  if (hasPantograph) {
    parts.metal = [
      at(box(0.4, 0.05, 0.4, 0.02), [0.7, top + 0.02, 0]),
      tube([0.86, 1.23, 0], [0.5, 1.47, 0], 0.016), tube([0.5, 1.47, 0], [0.8, 1.7, 0], 0.014),
      at(box(0.05, 0.02, 0.5, 0.008, 1), [0.8, 1.71, 0]),
    ];
  }
  return { hull, details: assemble(materials, parts) };
};

// Rame articulée, une motrice à chaque bout. La motrice de tête se transforme ; le reste de la rame sort derrière elle.
const createTrain = (materials) => {
  const solid = ({ hull, details }) => group(mesh(hull, materials.vehicle), details);
  const tail = solid(createTrainCar(materials, { isHead: true }));
  tail.rotation.y = Math.PI;
  tail.position.x = 3;
  return {
    ...createTrainCar(materials, { isHead: true, hasPantograph: true }),
    offset: 2.3,
    followers: [
      { object: group(tail), offset: -3, length: 3 },
      { object: solid(createTrainCar(materials, {})), offset: 0, length: 2.3 },
    ],
  };
};

const createBus = (materials) => {
  const [length, width, low, high] = [3.5, 1.02, 0.17, 1.3];
  const hull = createHull([
    [0, 0.88, low + 0.06, high - 0.1], [0.05, 0.98, low, high - 0.02], [0.2, width, low, high], [length / 2, width, low, high],
    [length - 0.3, width, low, high], [length - 0.08, 0.98, low, high - 0.04], [length, 0.86, low + 0.07, high - 0.18],
  ], { power: 7, top: 0.95 });
  const body = assemble(materials, {
    vehicle: [at(box(1.1, 0.12, 0.62, 0.05), [0.95, high + 0.03, 0]), at(box(0.7, 0.09, 0.56, 0.04), [2.4, high + 0.02, 0])],
    glass: [
      ...both((side) => [0.42, 0.93, 1.44, 1.95, 2.46].map((x) => at(box(0.45, 0.4, 0.03, 0.035), [x, 0.9, side * (width / 2 - 0.02)], [side * -0.045, 0, 0]))),
      at(box(0.04, 0.62, 0.84, 0.05), [length - 0.012, 0.84, 0], [0, 0, 0.045]),
      at(box(0.03, 0.3, 0.7, 0.04), [0.006, 0.94, 0]),
      // Portes vitrées, à droite.
      ...[2.93, 3.12].map((x) => at(box(0.16, 0.8, 0.03, 0.03), [x, 0.68, width / 2 - 0.014])),
      at(box(0.36, 0.4, 0.03, 0.035), [3.02, 0.9, -(width / 2 - 0.02)], [0.045, 0, 0]),
    ],
    light: both((side) => at(box(2.5, 0.06, 0.02, 0.01, 1), [1.45, 0.52, side * (width / 2 - 0.005)])),
    dark: [
      ...[0.72, 2.6].map((x) => arch(x, 0.262, 0.985)),
      ...both((side) => [
        tube([length - 0.12, 1.16, side * 0.46], [length + 0.08, 1.1, side * 0.6], 0.016),
        at(box(0.05, 0.2, 0.09, 0.025), [length + 0.07, 1.0, side * 0.61]),
      ]),
      at(box(0.03, 0.1, 0.62, 0.02), [length - 0.004, 0.32, 0]),
    ],
    lamp: [
      at(box(0.03, 0.1, 0.62, 0.02), [length - 0.02, 1.17, 0], [0, 0, 0.1]), // girouette
      ...both((side) => [
        at(box(0.05, 0.08, 0.17, 0.03), [length - 0.02, 0.42, side * 0.35]),
        at(box(0.03, 0.16, 0.07, 0.014), [0.012, 0.46, side * 0.4]),
      ]),
    ],
  });
  const spin = addWheels(body, materials, [0.72, 2.6].flatMap((x) => [[x, 0.42], [x, -0.42]]), 0.225, 0.2, 8);
  return { hull, details: body, animate: spin };
};

const createPlane = (materials) => {
  const hull = createHull([
    [0, 0.05, 0.26, 0.32], [0.35, 0.24, 0.1, 0.34], [0.9, 0.5, -0.17, 0.36], [1.5, 0.66, -0.31, 0.36], [2.9, 0.68, -0.32, 0.36],
    [3.4, 0.64, -0.31, 0.34], [3.7, 0.52, -0.27, 0.25], [3.9, 0.34, -0.2, 0.12], [4, 0.1, -0.11, 0],
  ], { power: 2.15 });
  // Voilure en flèche : bord d'attaque arrondi, saumon relevé.
  const wing = (side) => at(
    profile([[0, 0, 0.1], [0.95, 0, 0.1], [0.42, 1.05, 0.3], [-0.42, 2.55, 0.12], [-0.74, 2.55, 0.12], [-0.1, 0.9, 0.3]], 0.085, 0.038),
    [1.72, -0.16, side * 0.2], [HALF_TURN * side - 0.07 * side, 0, 0], [1, 1, side]
  );
  const winglet = (side) => at(
    profile([[0, 0, 0.05], [0.3, 0, 0.05], [0, 0.42, 0.06], [-0.14, 0.42, 0.06]], 0.045, 0.02, 3), [1.02, 0.02, side * 2.72], [side * 0.3, 0, 0]
  );
  const fin = at(profile([[0, 0, 0.08], [0.85, 0, 0.2], [0.18, 0.98, 0.1], [-0.16, 0.98, 0.08]], 0.075, 0.034), [0.18, 0.26, 0]);
  const stabilizer = (side) => at(
    profile([[0, 0, 0.05], [0.44, 0, 0.05], [-0.04, 0.92, 0.07], [-0.24, 0.92, 0.07]], 0.055, 0.025), [0.16, 0.26, side * 0.05], [HALF_TURN * side, 0, 0], [1, 1, side]
  );
  const nacelle = lathe([
    [0.1, 0], [0.16, 0.06], [0.185, 0.3], [0.185, 0.5], [0.165, 0.6], [0.14, 0.6], [0.13, 0.5],
  ]).rotateZ(-HALF_TURN);
  const fan = merge([
    at(disc(0.135, 0.02, 24), [0, 0, 0], [0, HALF_TURN, 0]),
  ]);
  const blades = Array.from({ length: 10 }, (_, index) => at(box(0.012, 0.115, 0.022, 0.004, 1).translate(0, 0.075, 0), [0, 0, 0], [(index / 10) * TURN, 0.5, 0]));
  const engines = [];
  const body = assemble(materials, {
    vehicle: [both(wing), both(winglet), fin, both(stabilizer), both((side) => [
      at(nacelle, [1.92, -0.44, side * 0.98]),
      at(box(0.4, 0.2, 0.05, 0.02), [2.05, -0.27, side * 0.98], [0, 0, -0.35]),
    ])],
    glass: [
      ...both((side) => [
        ...Array.from({ length: 17 }, (_, index) => at(box(0.062, 0.082, 0.02, 0.024), [1.12 + index * 0.125, 0.1, side * 0.328], [side * -0.1, 0, 0])),
        at(box(0.16, 0.1, 0.03, 0.02), [3.6, 0.14, side * 0.247], [side * -0.42, side * 0.4, -0.18]),
      ]),
      ...both((side) => at(box(0.13, 0.025, 0.14, 0.012), [3.735, 0.2, side * 0.085], [side * 0.3, 0, -0.62])),
    ],
    dark: both((side) => at(fan, [2.38, -0.44, side * 0.98])),
    light: both((side) => [
      at(box(0.012, 0.24, 0.02, 0.005, 1), [3.32, 0.06, side * 0.325], [side * -0.08, 0, 0]),
      at(box(0.012, 0.24, 0.02, 0.005, 1), [3.16, 0.06, side * 0.332], [side * -0.08, 0, 0]),
    ]),
  });
  [1, -1].forEach((side) => {
    const rotor = mesh(merge([...blades, at(new SphereGeometry(0.045, 14, 10), [0.02, 0, 0])]), materials.metal, [2.4, -0.44, side * 0.98]);
    engines.push(rotor);
    body.add(rotor);
  });
  // Train d'atterrissage : il se replie dès que l'avion quitte le sol.
  const gear = assemble(materials, {
    metal: [tube([3.25, -0.22, 0], [3.25, -0.52, 0], 0.022), ...both((side) => tube([1.85, -0.2, side * 0.3], [1.85, -0.52, side * 0.32], 0.028))],
    dark: [at(disc(0.075, 0.09, 18), [3.25, -0.54, 0]), ...both((side) => at(disc(0.09, 0.12, 18), [1.85, -0.525, side * 0.32]))],
  });
  body.add(gear);
  return {
    hull,
    details: body,
    animate: (_, time, altitude) => {
      engines.forEach((rotor) => { rotor.rotation.x = time * 9; });
      gear.scale.y = 1 - Math.min(1, altitude / 0.7);
      gear.visible = gear.scale.y > 0.05;
    },
  };
};

// Jambe ou bras en deux segments : le genou se place tout seul entre la hanche et le pied.
const createLimb = (material, [upper, lower], [thick, thin]) => {
  const segment = (length, radius) => mesh(new CapsuleGeometry(radius, length, 5, 12).translate(0, -length / 2, 0), material);
  const [thigh, shin] = [segment(upper, thick), segment(lower, thin)];
  const reach = ([x, y], [toX, toY], bend, z) => {
    const [dx, dy] = [toX - x, toY - y];
    const distance = Math.min(upper + lower - 1e-3, Math.hypot(dx, dy));
    const open = Math.acos((upper ** 2 + distance ** 2 - lower ** 2) / (2 * upper * distance));
    const heading = Math.atan2(dy, dx) + open * bend;
    const [kneeX, kneeY] = [x + Math.cos(heading) * upper, y + Math.sin(heading) * upper];
    thigh.position.set(x, y, z);
    thigh.rotation.z = heading + HALF_TURN;
    shin.position.set(kneeX, kneeY, z);
    shin.rotation.z = Math.atan2(toY - kneeY, toX - kneeX) + HALF_TURN;
  };
  return { objects: [thigh, shin], reach };
};

const createBike = (materials) => {
  const [rear, front, crank] = [[0.36, 0.36], [1.44, 0.36], [0.82, 0.34]];
  const radius = 0.36;
  const rider = group();
  const wheelParts = {
    dark: [new TorusGeometry(radius - 0.025, 0.026, 10, 44)],
    metal: [
      new TorusGeometry(radius - 0.06, 0.014, 8, 40), disc(0.03, 0.09, 12),
      ...Array.from({ length: 7 }, (_, index) => tube(
        [Math.cos((index / 7) * Math.PI) * (radius - 0.06), Math.sin((index / 7) * Math.PI) * (radius - 0.06)],
        [-Math.cos((index / 7) * Math.PI) * (radius - 0.06), -Math.sin((index / 7) * Math.PI) * (radius - 0.06)], 0.004, 5
      )),
    ],
  };
  const wheels = [rear, front].map(([x, y]) => {
    const wheel = assemble(materials, wheelParts);
    wheel.position.set(x, y, 0);
    return wheel;
  });
  const [seat, head] = [[0.66, 0.86], [1.3, 0.9]];
  const frame = assemble(materials, {
    vehicle: [
      tube(crank, seat, 0.027), tube(crank, [1.33, 0.78], 0.034), tube([0.68, 0.78], head, 0.026),
      ...both((side) => [tube([...rear, side * 0.045], [0.67, 0.8, side * 0.02], 0.014), tube([...rear, side * 0.045], [...crank, side * 0.03], 0.016)]),
      ...both((side) => tube([...front, side * 0.045], [1.32, 0.86, side * 0.03], 0.018)),
      tube([1.32, 0.76], [1.27, 1.02], 0.026),
    ],
    dark: [
      loft([[0.5, 0.17, 0.93, 0.985], [0.62, 0.15, 0.925, 0.985], [0.84, 0.05, 0.93, 0.975]], { power: 2.6, sides: 18 }),
      tube([1.27, 1.02, -0.2], [1.27, 1.02, 0.2], 0.018), ...both((side) => tube([1.27, 1.02, side * 0.2], [1.4, 1.0, side * 0.21], 0.02)),
    ],
    metal: [tube(seat, [0.64, 0.94], 0.018)],
  });
  const crankset = assemble(materials, {
    metal: [at(disc(0.085, 0.014, 24), [0, 0, 0.05]), tube([0, 0, 0.075], [0.16, 0, 0.075], 0.013), tube([0, 0, -0.075], [-0.16, 0, -0.075], 0.013)],
    dark: [at(box(0.1, 0.03, 0.09, 0.012), [0.16, 0, 0.13]), at(box(0.1, 0.03, 0.09, 0.012), [-0.16, 0, -0.13])],
  });
  crankset.position.set(...crank, 0);

  const hip = [0.66, 1.03];
  const hull = createHull(
    [[0, 0.22, -0.12, 0.13], [0.12, 0.3, -0.14, 0.14], [0.42, 0.36, -0.12, 0.15], [0.56, 0.28, -0.08, 0.13], [0.62, 0.12, -0.03, 0.08]],
    { power: 2.6 }, { turn: 0.86, move: [hip[0] - 0.04, hip[1] - 0.02] }
  );
  const torso = assemble(materials, {
    vehicle: [
      // Casque aérodynamique.
      at(new SphereGeometry(0.165, 26, 16, 0, TURN, 0, HALF_TURN * 1.05), [1.2, 1.72, 0], [0, 0, 0.1], [1.22, 0.95, 0.96]),
    ],
    light: [
      at(new SphereGeometry(0.142, 24, 18), [1.215, 1.685, 0], [0, 0, 0], [1, 1.12, 0.94]), tube([1.06, 1.5], [1.17, 1.62], 0.055),
      ...both((side) => [tube([1.0, 1.42, side * 0.17], [1.15, 1.18, side * 0.21], 0.05), tube([1.15, 1.18, side * 0.21], [1.36, 1.03, side * 0.2], 0.04)]),
    ],
  });
  const legs = [1, -1].map((side) => {
    const limb = createLimb(materials.light, [0.44, 0.44], [0.08, 0.058]);
    const shoe = mesh(loft([[-0.09, 0.07, 0, 0.08], [0, 0.085, 0, 0.09], [0.13, 0.05, 0, 0.045]], { power: 2.8, sides: 16 }), materials.dark);
    rider.add(...limb.objects, shoe);
    return { ...limb, shoe, side };
  });
  rider.add(...wheels, frame, crankset, torso);

  const animate = (distance) => {
    wheels.forEach((wheel) => { wheel.rotation.z = -distance / radius; });
    const turn = -distance / 0.62;
    crankset.rotation.z = turn;
    crankset.children.forEach((part) => part.updateMatrix());
    legs.forEach(({ reach, shoe, side }) => {
      const angle = turn + (side === 1 ? 0 : Math.PI);
      const [x, y] = [crank[0] + Math.cos(angle) * 0.16, crank[1] + Math.sin(angle) * 0.16];
      reach(hip, [x - 0.03, y + 0.09], 1, side * 0.115);
      shoe.position.set(x - 0.02, y + 0.012, side * 0.13);
    });
  };
  animate(0);
  return { hull, details: rider, animate };
};

const createWalker = (materials) => {
  const stride = 0.62;
  const hip = [0.42, 0.86];
  const shoulder = [0.46, 1.36];
  const walker = group();
  const hull = createHull(
    [[0.8, 0.25, -0.13, 0.13], [0.95, 0.3, -0.14, 0.14], [1.25, 0.38, -0.13, 0.14], [1.4, 0.32, -0.1, 0.11], [1.47, 0.14, -0.05, 0.06]],
    { power: 2.6 }, { turn: HALF_TURN, move: [hip[0], 0] }
  );
  const torso = assemble(materials, {
    vehicle: [
      at(new SphereGeometry(0.16, 24, 12, 0, TURN, 0, HALF_TURN), [0.47, 1.69, 0], [0, 0, -0.08]), // casquette
      at(lathe([[0, 0], [0.14, 0], [0.16, 0.012], [0.14, 0.024], [0, 0.026]], 24), [0.58, 1.69, 0], [0, 0, -0.12], [0.9, 1, 0.75]),
    ],
    light: [at(new SphereGeometry(0.145, 24, 18), [0.48, 1.66, 0], [0, 0, 0], [0.96, 1.12, 0.92]), tube([0.42, 1.44], [0.46, 1.56], 0.055)],
    dark: [
      // Sac à dos, tapis roulé et bretelles.
      at(box(0.25, 0.48, 0.34, 0.08, 4), [0.18, 1.2, 0]), at(box(0.09, 0.22, 0.26, 0.04, 3), [0.05, 1.1, 0]),
      ...both((side) => tube([0.36, 1.44, side * 0.12], [0.56, 1.12, side * 0.13], 0.02)),
    ],
    metal: [tube([0.17, 1.5, -0.2], [0.17, 1.5, 0.2], 0.07, 14)],
  });
  const legs = [1, -1].map((side) => {
    const limb = createLimb(materials.light, [0.4, 0.42], [0.085, 0.062]);
    const shoe = mesh(loft([[-0.1, 0.09, 0, 0.1], [0, 0.1, 0, 0.11], [0.17, 0.06, 0, 0.055]], { power: 2.8, sides: 16 }), materials.dark);
    const arm = createLimb(materials.vehicle, [0.27, 0.25], [0.056, 0.045]);
    const hand = mesh(new SphereGeometry(0.05, 14, 10), materials.light);
    walker.add(...limb.objects, shoe, ...arm.objects, hand);
    return { ...limb, shoe, arm, hand, side };
  });
  const pole = mesh(merge([tube([0, 0.05], [0, -0.95], 0.014)]), materials.metal);
  walker.add(torso, pole);

  const animate = (distance) => {
    legs.forEach(({ reach, shoe, arm, hand, side }) => {
      // Un pas : le pied posé recule avec le sol, puis repasse devant en l'air.
      const phase = (((distance / (stride * 2)) + (side === 1 ? 0 : 0.5)) % 1 + 1) % 1;
      const isDown = phase < 0.5;
      const x = isDown ? stride / 2 - phase * 2 * stride : -stride / 2 + (phase - 0.5) * 2 * stride;
      const y = isDown ? 0 : Math.sin((phase - 0.5) * TURN) * 0.15;
      reach(hip, [hip[0] + x - 0.02, y + 0.1], 1, side * 0.1);
      shoe.position.set(hip[0] + x, y, side * 0.1);
      shoe.rotation.z = isDown ? 0 : Math.cos((phase - 0.5) * TURN) * -0.4;
      const swing = -x * 0.55;
      const grip = [shoulder[0] + 0.14 + swing * 0.8, 0.98 + Math.abs(swing) * 0.25];
      arm.reach(shoulder, grip, -1, side * 0.225);
      hand.position.set(...grip, side * 0.225);
      if (side === 1) {
        pole.position.set(...grip, side * 0.235);
        pole.rotation.z = -0.12 + swing * 0.5;
      }
    });
  };
  animate(0.2);
  return { hull, details: walker, animate };
};

// hull : la coque, seule pièce qui se transforme. details : tout le reste, qui rentre dans la coque puis en ressort.
// offset : distance entre le bout de la trace et l'arrière. base : hauteur au-dessus du sol. view : distance de la caméra. shade : ombre au sol.
export const createVehicles = (materials) => {
  const vehicles = {
    DRIVING: { ...createCar(materials), length: 2.16, width: 1, view: 20 },
    TRANSIT: { ...createBus(materials), length: 3.5, width: 1.05, view: 22, center: 1.8 },
    TRAIN: { ...createTrain(materials), length: 3, width: 1, view: 24, base: 0.16 },
    PLANE: { ...createPlane(materials), length: 4, width: 1, view: 27, center: 2, base: 0.69, shade: 0.6 },
    BICYCLING: { ...createBike(materials), length: 1.8, width: 0.4, view: 14.5 },
    WALKING: { ...createWalker(materials), length: 0.8, width: 0.5, view: 14.5, center: 0.5 },
  };
  Object.entries(vehicles).forEach(([mode, vehicle]) => {
    const { hull, details } = vehicle;
    hull.computeBoundingBox();
    const shell = mesh(hull, materials.vehicle);
    vehicles[mode] = {
      offset: 0, center: 1, base: 0.07, shade: 1, followers: [], animate: () => {}, ...vehicle, shell, object: group(shell, details), heart: hull.boundingBox.getCenter(new Vector3()),
    };
  });
  return vehicles;
};

// Une coque qui passe d'un véhicule à l'autre, point par point. shape(from, to, t) la met en forme.
export const createMorph = (vehicles, material) => {
  const geometry = vehicles.DRIVING.hull.clone();
  const object = mesh(geometry, material);
  object.frustumCulled = false;
  const shape = (from, to, t) => {
    const { array } = geometry.attributes.position;
    const [start, end] = [from, to].map((mode) => vehicles[mode].hull.attributes.position.array);
    for (let index = 0; index < array.length; index += 1) array[index] = start[index] + (end[index] - start[index]) * t;
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  return { object, shape };
};
