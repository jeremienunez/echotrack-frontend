// src/scene3d/stage.js
// La scène Three.js : un monde blanc et lisse, des véhicules prune, et une seule chose en couleur vive, la trace de CO₂.
import {
  AmbientLight, BufferAttribute, BufferGeometry, Color, DirectionalLight, DynamicDrawUsage, Fog, Group, HemisphereLight,
  InstancedMesh, LatheGeometry, Mesh, MeshStandardMaterial, NeutralToneMapping, Object3D, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene,
  SphereGeometry, Vector2, Vector3, WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EMISSION_FACTORS } from '../utils/journeys';
import {
  coilHeight, createRibbon, createWinding, fillRibbon, lerp, ROAD_LENGTH, ROAD_START, roadAt, roundedSection, smooth, span, STOPS
} from './curves';
import { createVehicles, mesh, pinGeometry, roofGeometry, treeGeometry, trunkGeometry } from './models';

export const COLORS = { trace: '#ff4a2b', prune: '#2a1628', day: '#e4e0df', evening: '#a5929d', night: '#1f101d' };

const FACE = 4.6; // hauteur de la trace pour 1 kg de CO₂ par kilomètre
const TRACE_WIDTH = 0.5;
const RINGS = 420;
const LAND_WIDTH = 9.6;
const START = ROAD_START;
const GAP = 6.4; // entre deux colonnes de mois
const SECTION_STEPS = 4;

const LAND_ENDS = [-0.6, ROAD_LENGTH + 2.4];
const ROAD_ENDS = [-0.8, ROAD_LENGTH + 2.6];

const heightOf = (mode) => EMISSION_FACTORS[mode] * FACE;

const random = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const toGeometry = ({ positions, normals, indices }) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3).setUsage(DynamicDrawUsage));
  geometry.setIndex(new BufferAttribute(indices, 1));
  return geometry;
};

// Bande fixe le long de la route : la terre, la chaussée.
const strip = (width, height, radius, y, from, to, rings, material) => {
  const points = roundedSection(width, height, radius, 5);
  const ribbon = createRibbon(rings, points.length);
  fillRibbon(ribbon, { points, middle: height / 2 }, (ring) => ({ ...roadAt(lerp(from, to, ring / (rings - 1))), y }));
  return mesh(toGeometry(ribbon), material, [0, 0, 0], { cast: false, receive: true });
};

const cylinder = (radius, height, bevel = 0.12) => {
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

const createMaterials = () => ({
  land: new MeshStandardMaterial({ color: '#e7e3e2', roughness: 0.92 }),
  road: new MeshStandardMaterial({ color: '#b9b2b5', roughness: 0.85 }),
  clay: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }),
  light: new MeshStandardMaterial({ color: '#f7f4f2', roughness: 0.5 }),
  dark: new MeshStandardMaterial({ color: '#150b14', roughness: 0.6 }),
  vehicle: new MeshStandardMaterial({ color: '#4a2745', roughness: 0.28, metalness: 0.05 }),
  glass: new MeshStandardMaterial({ color: '#d8d2d6', roughness: 0.12, metalness: 0.2 }),
  window: new MeshStandardMaterial({ color: '#c9c0c5', roughness: 0.4, emissive: '#fff1dc', emissiveIntensity: 0 }),
  trace: new MeshStandardMaterial({ color: COLORS.trace, roughness: 0.3, emissive: COLORS.trace, emissiveIntensity: 0.12 }),
  column: new MeshStandardMaterial({ color: '#efe9ec', roughness: 0.45 }),
});

const place = (instances, index, { x, y = 0, z, turn = 0, scale = [1, 1, 1] }, helper) => {
  helper.position.set(x, y, z);
  helper.rotation.set(0, turn, 0);
  helper.scale.set(...scale);
  helper.updateMatrix();
  instances.setMatrixAt(index, helper.matrix);
};

const instanced = (geometry, material, items, helper) => {
  const object = new InstancedMesh(geometry, material, items.length);
  items.forEach((item, index) => place(object, index, item, helper));
  object.castShadow = true;
  object.receiveShadow = true;
  object.frustumCulled = false;
  return object;
};

// Un point à côté de la route : side > 0 à droite du sens de marche.
const beside = (s, side) => {
  const { x, z, dx, dz } = roadAt(s);
  return { x: x - dz * side, z: z + dx * side, turn: -Math.atan2(dz, dx) };
};

const createDecor = (materials) => {
  const helper = new Object3D();
  const world = new Group();
  world.add(
    strip(LAND_WIDTH, 1.7, 0.75, -1.7, LAND_ENDS[0], LAND_ENDS[1], 260, materials.land),
    strip(2.3, 0.09, 0.045, -0.02, ROAD_ENDS[0], ROAD_ENDS[1], 260, materials.road)
  );
  // Bouts arrondis, à Nice comme à Lyon.
  LAND_ENDS.forEach((s) => {
    const { x, z } = roadAt(s);
    world.add(mesh(cylinder(LAND_WIDTH / 2, 1.7, 0.75), materials.land, [x, -1.705, z], { cast: false, receive: true }));
  });
  ROAD_ENDS.forEach((s) => {
    const { x, z } = roadAt(s);
    world.add(mesh(cylinder(1.15, 0.09, 0.045), materials.road, [x, -0.021, z], { cast: false, receive: true }));
  });

  // Ligne centrale, que la trace recouvre au passage.
  const dashes = Array.from({ length: Math.floor(ROAD_LENGTH / 1.5) + 3 }, (_, index) => ({
    ...beside(index * 1.5 - 1.4, 0), y: 0.075, scale: [0.6, 0.02, 0.09],
  }));

  // La caméra reste à droite de la route : de ce côté le décor est bas et clairsemé, pour ne jamais cacher la trace.
  const [trees, houses, roofs, towers, windows, hills] = [[], [], [], [], [], []];
  for (let s = 5; s < ROAD_LENGTH - 12; s += 6.5) {
    const seed = random(s);
    const size = 1 + seed * 0.8;
    hills.push({ ...beside(s, -(4.7 - size * 0.7)), y: -0.05, scale: [size * 1.6, size * 0.8, size * 0.95], s, side: -1, size });
    if (seed > 0.5) hills.push({ ...beside(s + 3, 4.1), y: -0.05, scale: [1.2, 0.5, 0.75], s: s + 3, side: 1, size: 0.8 });
  }
  const isFree = (s, side) => !hills.some((hill) => hill.side === Math.sign(side) && Math.abs(hill.s - s) < hill.size * 1.75);
  for (let index = 0; index < 190; index += 1) {
    const s = (index / 190) * (ROAD_LENGTH - 8) - 2.4;
    const seed = random(index);
    const isNear = index % 3 === 0;
    const side = isNear ? 2.5 + random(index + 40) * 1.6 : -(1.8 + random(index + 40) * 2.3);
    if (!isFree(s, side)) continue;
    if (index % 11 === 4) {
      const spot = beside(s, isNear ? 3.4 : -2.8);
      const tall = 0.7 + seed * 0.3;
      houses.push({ ...spot, y: tall / 2, scale: [1.2, tall, 1] });
      roofs.push({ ...spot, y: tall - 0.03, scale: [1.2, 0.8, 1] });
    } else if (seed > (isNear ? 0.45 : 0.2)) {
      const size = (isNear ? 0.5 : 0.7) + random(index + 80) * (isNear ? 0.3 : 0.6);
      trees.push({ ...beside(s, side), scale: [size, size * (0.85 + seed * 0.5), size] });
    }
  }
  // Lyon : des immeubles serrés à l'arrivée, bas du côté de la caméra.
  for (let index = 0; index < 30; index += 1) {
    const s = ROAD_LENGTH - 8 + Math.floor(index / 3) * 1.25;
    const row = index % 3;
    const side = [2.6, -2.1, -3.5][row] - random(index + 7) * 0.3;
    const tall = [0.7 + random(index + 11) * 0.5, 1.2 + random(index + 11) * 1.8, 2 + random(index + 11) * 2.6][row];
    const spot = beside(s, side);
    towers.push({ ...spot, y: tall / 2, scale: [0.95, tall, 0.95] });
    for (let floor = 0; floor < Math.floor((tall - 0.15) / 0.42); floor += 1) {
      if (random(index * 9 + floor) > 0.3) windows.push({ ...spot, y: 0.36 + floor * 0.42, scale: [0.56, 0.16, 0.975] });
      if (random(index * 5 + floor) > 0.4) windows.push({ ...spot, y: 0.36 + floor * 0.42, scale: [0.975, 0.16, 0.5] });
    }
  }

  const block = new RoundedBoxGeometry(1, 1, 1, 4, 0.09);
  world.add(
    instanced(new RoundedBoxGeometry(1, 1, 1, 2, 0.05), materials.light, dashes, helper),
    instanced(treeGeometry(), materials.clay, trees, helper),
    instanced(trunkGeometry(), materials.road, trees, helper),
    instanced(block, materials.clay, houses, helper),
    instanced(roofGeometry(), materials.column, roofs, helper),
    instanced(new SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), materials.land, hills, helper),
    instanced(block, materials.clay, towers, helper),
    instanced(new RoundedBoxGeometry(1, 1, 1, 2, 0.05), materials.window, windows, helper)
  );
  const lastWindows = world.children.at(-1);
  lastWindows.castShadow = false;
  return world;
};

// Une colonne par mois, un étage par trajet. La hauteur suit la même échelle que la trace enroulée.
const createChart = (materials, months, kgHeight) => {
  const chart = new Group();
  const floor = mesh(
    new RoundedBoxGeometry((months.length - 1) * GAP + 8, 0.5, 8, 5, 0.24), materials.road, [-((months.length - 1) * GAP) / 2, -0.25, 0],
    { cast: false, receive: true }
  );
  chart.add(floor);
  const columns = months.map(({ layers }, index) => {
    const column = new Group();
    column.position.x = (index - months.length + 1) * GAP;
    let base = 0;
    layers.forEach((kg) => {
      const tall = kg * kgHeight;
      column.add(mesh(cylinder(2.25, Math.max(0.12, tall - 0.06), Math.min(0.12, tall / 3)), materials.column, [0, base, 0], { receive: true }));
      base += tall;
    });
    chart.add(column);
    return { column, height: base };
  });
  return { chart, columns, floor };
};

const mixVector = (target, from, to, t) => target.copy(from).lerp(to, t);

/**
 * Crée la scène dans un canvas. render(state) dessine une image :
 * travel (0 à 1), mode, previousMode, swap (0 à 1), overview, coil, bilan (0 à 1), shiftX et shiftY (décalage du sujet à l'écran), time.
 */
export const createStage = ({ canvas, context, months, isLight = false }) => {
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const [day, evening, night] = [COLORS.day, COLORS.evening, COLORS.night].map((color) => new Color(color));
  scene.background = day.clone();
  scene.fog = new Fog(scene.background, 30, 70);

  const environment = new PMREMGenerator(renderer);
  scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new PerspectiveCamera(26, 1, 0.5, 400);
  const sun = new DirectionalLight('#ffffff', 2);
  const sky = new HemisphereLight('#ffffff', '#ded3d9', 0.6);
  const glow = new AmbientLight('#b04f96', 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(isLight ? 1024 : 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target, sky, glow);

  const materials = createMaterials();
  const world = createDecor(materials);
  scene.add(world);

  const vehicles = createVehicles(materials);
  Object.values(vehicles).forEach(({ parts }) => parts.forEach(({ object }) => world.add(object)));

  const pins = [[START - 2.6, materials.vehicle], [ROAD_LENGTH + 2.6, materials.vehicle]].map(([s, material]) => {
    const { x, z } = beside(s, -1.9);
    const pin = mesh(pinGeometry(), material, [x, 0, z]);
    world.add(pin);
    return pin;
  });

  const sectionSize = roundedSection(1, 1, 0.2, SECTION_STEPS).length;
  const ribbon = createRibbon(RINGS, sectionSize);
  const traceGeometry = toGeometry(ribbon);
  const trace = new Mesh(traceGeometry, materials.trace);
  trace.castShadow = true;
  trace.receiveShadow = true;
  trace.frustumCulled = false;
  scene.add(trace);

  // 1 kg de CO₂ occupe la même hauteur dans la colonne enroulée et dans celles des autres mois.
  const kgHeight = coilHeight(heightOf('DRIVING')) / (EMISSION_FACTORS.DRIVING * 470);
  const { chart, columns } = createChart(materials, months, kgHeight);
  scene.add(chart);
  const lastBase = columns.at(-1)?.height ?? 0;

  const wind = createWinding(RINGS);
  const size = { width: 1, height: 1 };
  let showsMonths = false;
  const [position, target, nextPosition, nextTarget, projected] = Array.from({ length: 5 }, () => new Vector3());

  const updateTrace = ({ end, tall, lift, coil }) => {
    trace.visible = tall > 0.02 && end > START + 0.4;
    if (!trace.visible) return;
    const points = roundedSection(TRACE_WIDTH, tall, 0.16, SECTION_STEPS);
    const frames = coil === 0 ? null : wind({ t: coil, tall, ground: lift + 0.06, base: lastBase });
    fillRibbon(ribbon, { points, middle: tall / 2 }, (ring) => {
      const s = lerp(START, end, ring / (RINGS - 1));
      return coil === 0 ? { ...roadAt(s), y: lift + 0.06 } : frames[ring];
    });
    traceGeometry.attributes.position.needsUpdate = true;
    traceGeometry.attributes.normal.needsUpdate = true;
  };

  const updateVehicles = ({ mode, previousMode, swap, s, time, visible }) => {
    Object.entries(vehicles).forEach(([key, { parts, lift }]) => {
      const isLeaving = key === previousMode && previousMode !== mode;
      const presence = key === mode ? (previousMode === mode ? 1 : smooth(span(swap, 0.3, 1))) : (isLeaving ? 1 - smooth(span(swap, 0, 0.4)) : 0);
      parts.forEach(({ object, offset }) => {
        object.visible = visible && presence > 0.01;
        if (!object.visible) return;
        const { x, z, dx, dz } = roadAt(s + offset);
        const float = lift ? Math.sin(time * 1.4) * 0.12 : 0;
        object.position.set(x, lift + float + (lift ? heightOf(key) / 2 : 0.07) + (1 - presence) * 1.4, z);
        object.rotation.set(0, -Math.atan2(dz, dx), 0);
        object.scale.setScalar(Math.max(0.01, presence));
      });
    });
  };

  const resize = (width, height, dpr) => {
    Object.assign(size, { width, height });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
  };

  const render = (state) => {
    const {
      travel = 0, mode = 'DRIVING', previousMode = mode, swap = 1, overview = 0, coil = 0, bilan = 0, shiftX = 0, shiftY = 0, time = 0, zoom = 1,
    } = state;
    const isNarrow = size.width < size.height;
    const s = START + travel * (ROAD_LENGTH - START - 1);
    const tall = lerp(heightOf(previousMode), heightOf(mode), smooth(swap));
    const lift = lerp(vehicles[previousMode].lift, vehicles[mode].lift, smooth(swap));
    const dusk = smooth(span(travel, 0.62, 0.97));

    updateTrace({ end: s + 0.1, tall, lift, coil });
    updateVehicles({ mode, previousMode, swap, s, time, visible: coil < 0.02 });
    pins.forEach((pin, index) => { pin.position.y = 0.75 + Math.sin(time * 1.8 + index) * 0.08; });

    // Le monde s'efface sous la trace qui s'enroule.
    const sink = smooth(span(coil, 0, 0.55));
    world.position.y = -sink * 26;
    world.visible = sink < 0.99;
    chart.visible = bilan > 0 || coil > 0.55;
    const rise = smooth(span(coil, 0.55, 1));
    chart.position.y = (1 - rise) * -14;
    columns.forEach(({ column }, index) => {
      const isLast = index === columns.length - 1;
      const grow = isLast ? 1 : smooth(span(bilan, (columns.length - 2 - index) * 0.11, (columns.length - 2 - index) * 0.11 + 0.45));
      column.visible = grow > 0.01;
      column.scale.y = Math.max(0.01, grow);
    });

    // Lumière : le jour tombe avec la route.
    if (dusk < 0.5) scene.background.copy(day).lerp(evening, dusk * 2);
    else scene.background.copy(evening).lerp(night, dusk * 2 - 1);
    scene.fog.color.copy(scene.background);
    sun.intensity = lerp(2.1, 0.75, dusk);
    sky.intensity = lerp(1.05, 0.14, dusk);
    glow.intensity = lerp(0, 0.55, dusk);
    scene.environmentIntensity = lerp(0.3, 0.13, dusk);
    materials.window.emissiveIntensity = lerp(0, 1.6, dusk);
    materials.trace.emissiveIntensity = lerp(0.1, 0.45, dusk);

    // Suivre le véhicule, en tournant lentement autour de lui.
    const center = roadAt(s + (mode === 'TRAIN' ? 2.6 : 1));
    const distance = (isNarrow ? 30 : 25) / zoom;
    const elevation = lerp(0.46, 0.6, smooth(travel));
    target.set(center.x, 0.8 + lift * 0.5, center.z);
    const ground = Math.cos(elevation) * distance;
    // Direction moyenne de la route autour du véhicule : la caméra ne suit pas chaque virage au degré près.
    const [behind, ahead] = [roadAt(s - 7), roadAt(s + 7)];
    const heading = Math.atan2(ahead.z - behind.z, ahead.x - behind.x);
    // À droite de la route, un peu en arrière, avec un lent balancement au fil du trajet.
    const angle = heading + lerp(2.02, 2.5, 0.5 - 0.5 * Math.cos(travel * Math.PI * 3)); // 90° = pile sur le côté
    position.set(target.x + Math.cos(angle) * ground, target.y + Math.sin(elevation) * distance, target.z + Math.sin(angle) * ground);
    let reach = 34;

    const wide = smooth(overview);
    if (wide > 0) {
      const away = isNarrow ? 214 : 128;
      nextTarget.set(0, 0, 1.5);
      nextPosition.set(away * 0.1, away * 0.86, away * 0.5);
      mixVector(position, position, nextPosition, wide);
      mixVector(target, target, nextTarget, wide);
      reach = lerp(reach, 250, wide);
    }
    const close = smooth(span(coil, 0.05, 0.8));
    if (close > 0) {
      nextTarget.set(0, 3.8, 0);
      nextPosition.set(9, 14, isNarrow ? 46 : 31);
      mixVector(position, position, nextPosition, close);
      mixVector(target, target, nextTarget, close);
      reach = lerp(reach, 60, close);
    }
    const chartView = smooth(span(bilan, 0, 0.8));
    showsMonths = bilan > 0.75;
    if (chartView > 0) {
      const middle = -((columns.length - 1) * GAP) / 2;
      if (isNarrow) nextTarget.set(-6.5, 1.5, 0);
      else nextTarget.set(middle, 3, 0);
      nextPosition.set(isNarrow ? 46 : middle + 14, isNarrow ? 36 : 24, isNarrow ? 82 : 68);
      mixVector(position, position, nextPosition, chartView);
      mixVector(target, target, nextTarget, chartView);
      reach = lerp(reach, 130, chartView);
    }
    scene.fog.near = reach * 0.95;
    scene.fog.far = reach * 2.1;
    camera.position.copy(position);
    camera.lookAt(target);
    camera.setViewOffset(size.width, size.height, -shiftX * size.width, -shiftY * size.height, size.width, size.height);
    camera.updateProjectionMatrix();

    // L'ombre ne couvre que ce que l'on regarde : elle reste nette.
    const half = lerp(lerp(17, 46, wide), lerp(12, 24, chartView), close);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 160 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.copy(target);
    // Le soleil reste à gauche de la caméra : la face visible de la trace est toujours éclairée.
    const light = Math.atan2(position.z - target.z, position.x - target.x) + 0.95;
    sun.position.set(target.x + Math.cos(light) * 34, target.y + 40, target.z + Math.sin(light) * 34);

    renderer.render(scene, camera);
  };

  // Place des textes à l'écran, en pixels : les villes le long de la route, puis les mois au pied des colonnes.
  const onScreen = (x, y, z) => {
    projected.set(x, y, z).project(camera);
    return {
      x: ((projected.x + 1) / 2) * size.width,
      y: ((1 - projected.y) / 2) * size.height,
      isInside: Math.abs(projected.x) < 1.05 && Math.abs(projected.y) < 1.05,
    };
  };

  const labels = () => [
    ...STOPS.map(({ name, s }) => {
      const { x, z } = beside(s, -2.6);
      const { isInside, ...spot } = onScreen(x, 2 + world.position.y, z);
      const isNear = position.distanceTo(nextTarget.set(x, 0, z)) < scene.fog.near * 1.15;
      return { ...spot, name, isMonth: false, isVisible: world.visible && world.position.y > -1 && isInside && isNear };
    }),
    ...months.map(({ month }, index) => {
      const { isInside, ...spot } = onScreen((index - months.length + 1) * GAP, 0, 3.4);
      return { ...spot, name: month, isMonth: true, isVisible: chart.visible && showsMonths && isInside };
    }),
  ];

  const dispose = () => {
    scene.traverse((object) => object.geometry?.dispose());
    Object.values(materials).forEach((material) => material.dispose());
    environment.dispose();
    renderer.dispose();
  };

  return { resize, render, labels, dispose, renderer };
};
