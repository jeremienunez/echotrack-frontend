// src/scene3d/stage.js
// La scène Three.js : un pays clair et lisse, un véhicule et un décor par mode, et une seule chose en couleur vive, la trace de CO₂.
import {
  AmbientLight, Color, DataTexture, DirectionalLight, Fog, Group, HemisphereLight, LinearFilter, Mesh, MeshBasicMaterial, NeutralToneMapping,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SpotLight, SRGBColorSpace, Vector3, WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PANTONE, PRUNE } from '../theme/colors';
import { EMISSION_FACTORS } from '../utils/journeys';
import {
  coilHeight, createRibbon, createWinding, fillRibbon, lerp, ROAD_LENGTH, ROAD_START, roadAt, roundedSection, smooth, span, STOPS
} from './curves';
import { createMaterials } from './materials';
import { createSetting, RUNWAY } from './settings';
import { cylinder, mesh } from './shapes';
import { createVehicles } from './vehicles';
import { beside, createPin, createWorld, toGeometry } from './world';

// Le ciel, du haut vers l'horizon.
const SKY = [[PANTONE.argile, '#e6e2dc'], ['#9b8891', '#cdbcbf'], ['#1a0d16', '#4c3046']];
const SKY_ROWS = 32;

const FACE = 4.6; // hauteur de la trace pour 1 kg de CO₂ par kilomètre
const TRACE_WIDTH = 0.5;
const RINGS = 420;
const START = ROAD_START;
const GAP = 6.4; // entre deux colonnes de mois
const SECTION_STEPS = 4;
const GROUND = 0.07; // dessus de la chaussée

const heightOf = (mode) => EMISSION_FACTORS[mode] * FACE;

// L'avion roule, décolle après Nice et se pose avant Lyon : part de l'altitude de croisière à chaque point de la route.
const altitudeAt = (s) => smooth(span(s, RUNWAY - 5, RUNWAY + 9)) * (1 - smooth(span(s, ROAD_LENGTH - RUNWAY - 9, ROAD_LENGTH - RUNWAY + 6)));

// Ombre douce posée sous le véhicule : elle l'ancre au sol.
const createContactShadow = () => {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let index = 0; index < size * size; index += 1) {
    const [x, y] = [((index % size) + 0.5) / size - 0.5, (Math.floor(index / size) + 0.5) / size - 0.5];
    const edge = Math.max(0, 1 - Math.hypot(x, y) * 2);
    pixels.set([255, 255, 255, Math.round(255 * smooth(edge))], index * 4);
  }
  const map = new DataTexture(pixels, size, size);
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  const shadow = new Mesh(
    new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map, color: PRUNE[950], transparent: true, depthWrite: false, toneMapped: false })
  );
  shadow.renderOrder = 1;
  return shadow;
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
  const skies = SKY.map((pair) => pair.map((color) => new Color(color)));
  const skyPixels = new Uint8Array(SKY_ROWS * 4).fill(255);
  scene.background = new DataTexture(skyPixels, 1, SKY_ROWS);
  Object.assign(scene.background, { colorSpace: SRGBColorSpace, magFilter: LinearFilter });
  scene.fog = new Fog('#ffffff', 30, 70);

  const environment = new PMREMGenerator(renderer);
  scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new PerspectiveCamera(26, 1, 0.5, 400);
  const sun = new DirectionalLight('#fffaf3', 2);
  const sky = new HemisphereLight('#ffffff', '#cfc4c4', 0.6);
  const glow = new AmbientLight('#9c5583', 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(isLight ? 1024 : 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  // Phares, allumés à la tombée du jour.
  const beam = new SpotLight('#ffe9c9', 0, 16, 0.5, 0.9, 1.2);
  scene.add(sun, sun.target, sky, glow, beam, beam.target);

  const materials = createMaterials();
  const world = createWorld(materials);
  scene.add(world);

  const vehicles = createVehicles(materials);
  Object.values(vehicles).forEach(({ parts }) => parts.forEach(({ object }) => world.add(object)));
  const contact = createContactShadow();
  world.add(contact);

  // Le décor d'un mode n'est construit qu'à son premier passage.
  const settings = {};
  const settingOf = (mode) => {
    if (!settings[mode]) {
      settings[mode] = createSetting(materials, mode);
      settings[mode].forEach(({ group }) => world.add(group));
    }
    return settings[mode];
  };

  const pins = [[START - 2, 2.2], [ROAD_LENGTH + 2.6, -2.1]].map(([s, side]) => {
    const { x, z } = beside(s, side);
    const pin = createPin(materials);
    pin.position.set(x, 0, z);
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

  const [zenith, horizon, tone] = [new Color(), new Color(), new Color()];
  const paintSky = (dusk) => {
    const [from, to, t] = dusk < 0.5 ? [skies[0], skies[1], dusk * 2] : [skies[1], skies[2], dusk * 2 - 1];
    zenith.copy(from[0]).lerp(to[0], t);
    horizon.copy(from[1]).lerp(to[1], t);
    for (let row = 0; row < SKY_ROWS; row += 1) {
      tone.copy(horizon).lerp(zenith, smooth(row / (SKY_ROWS - 1))).convertLinearToSRGB();
      skyPixels.set([tone.r * 255, tone.g * 255, tone.b * 255], row * 4);
    }
    scene.background.needsUpdate = true;
    scene.fog.color.copy(horizon).lerp(zenith, 0.35);
  };

  const updateTrace = ({ end, tall, lift, coil }) => {
    trace.visible = tall > 0.02 && end > START + 0.4;
    if (!trace.visible) return;
    const points = roundedSection(TRACE_WIDTH, tall, 0.16, SECTION_STEPS);
    const riseAt = (s) => lift * altitudeAt(s);
    const frames = coil === 0 ? null : wind({ t: coil, tall, ground: GROUND - 0.01, base: lastBase, riseAt });
    fillRibbon(ribbon, { points, middle: tall / 2 }, (ring) => {
      const s = lerp(START, end, ring / (RINGS - 1));
      return coil === 0 ? { ...roadAt(s), y: GROUND - 0.01 + riseAt(s) } : frames[ring];
    });
    traceGeometry.attributes.position.needsUpdate = true;
    traceGeometry.attributes.normal.needsUpdate = true;
  };

  // Part visible d'un mode : l'ancien s'efface d'abord, puis le nouveau arrive.
  const presenceOf = (key, { mode, previousMode, swap }) => {
    if (key === mode) return previousMode === mode ? 1 : smooth(span(swap, 0.35, 1));
    return key === previousMode ? 1 - smooth(span(swap, 0, 0.45)) : 0;
  };

  const updateSettings = (state) => {
    [state.previousMode, state.mode].forEach(settingOf);
    Object.entries(settings).forEach(([key, layers]) => {
      const presence = presenceOf(key, state);
      layers.forEach(({ group, rise }) => {
        group.visible = presence > 0.01;
        group.scale.y = rise ? 1 : Math.max(0.01, presence);
        group.position.y = (1 - presence) * rise;
      });
    });
  };

  const updateVehicles = ({ s, time, visible, ...state }) => {
    contact.visible = false;
    Object.entries(vehicles).forEach(([key, { parts, lift, base = GROUND, animate, length, width }]) => {
      const presence = visible ? presenceOf(key, state) : 0;
      parts.forEach(({ object }) => { object.visible = presence > 0.01; });
      if (presence <= 0.01) return;
      animate(s, time);
      const reach = Math.max(...parts.map(({ offset, length: own = 0 }) => offset + own));
      const start = Math.min(s, ROAD_LENGTH + 2.8 - reach); // la rame s'arrête au bout du quai
      parts.forEach(({ object, offset, length: own = 0 }) => {
        // Une caisse longue s'aligne sur la corde entre ses deux bouts.
        const [back, ahead] = [roadAt(start + offset * presence), roadAt(start + offset * presence + (own || 1.6))];
        const heading = Math.atan2(ahead.z - back.z, ahead.x - back.x);
        const height = lift * altitudeAt(s);
        const climb = Math.atan((lift * (altitudeAt(s + 1) - altitudeAt(s - 1))) / 2);
        const float = lift ? Math.sin(time * 1.4) * 0.06 * altitudeAt(s) : 0;
        const above = lift ? 0.62 : 0; // l'avion, posé sur la trace qu'il laisse
        object.position.set(back.x, base + height + float + above + (1 - presence) * 1.2, back.z);
        object.rotation.set(0, -heading, climb > 0 ? climb : climb * 0.45, 'YZX');
        object.scale.setScalar(Math.max(0.01, presence));
      });
      if (length && key === state.mode) {
        const { x, z, dx, dz } = roadAt(s + length / 2);
        contact.visible = true;
        contact.position.set(x, GROUND + 0.012, z);
        contact.rotation.y = -Math.atan2(dz, dx);
        contact.scale.set(length * 1.35, 1, width * 1.7);
        contact.material.opacity = 0.5 * presence;
      }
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
    const change = smooth(swap);
    const [before, now] = [vehicles[previousMode], vehicles[mode]];
    const tall = lerp(heightOf(previousMode), heightOf(mode), change);
    const lift = lerp(before.lift, now.lift, change);
    const dusk = smooth(span(travel, 0.66, 0.94));

    updateTrace({ end: s + 0.1, tall, lift, coil });
    updateSettings({ mode, previousMode, swap });
    updateVehicles({ mode, previousMode, swap, s, time, visible: coil < 0.02 });
    pins.forEach((pin, index) => {
      pin.position.y = 0.75 + Math.sin(time * 1.8 + index) * 0.08;
      pin.rotation.y = time * 0.5;
    });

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
    paintSky(dusk);
    sun.intensity = lerp(2.3, 0.7, dusk);
    sky.intensity = lerp(0.95, 0.14, dusk);
    glow.intensity = lerp(0, 0.6, dusk);
    scene.environmentIntensity = lerp(0.32, 0.13, dusk);
    materials.window.emissiveIntensity = lerp(0, 1.5, dusk);
    materials.lamp.emissiveIntensity = lerp(0.15, 2.4, dusk);
    materials.trace.emissiveIntensity = lerp(0.1, 0.42, dusk);
    beam.intensity = lift || coil > 0 ? 0 : dusk * 26;
    if (beam.intensity) {
      const front = Math.min(s + (now.length || 5.6), ROAD_LENGTH + 2.8);
      const [lampAt, aim] = [roadAt(front), roadAt(front + 4)];
      beam.position.set(lampAt.x, 0.62, lampAt.z);
      beam.target.position.set(aim.x, 0, aim.z);
    }

    // Suivre le véhicule, en tournant lentement autour de lui.
    const center = roadAt(s + lerp(before.center, now.center, change));
    const distance = (lerp(before.view, now.view, change) * (isNarrow ? 1.2 : 1)) / zoom;
    const elevation = lerp(0.42, 0.56, smooth(travel));
    target.set(center.x, 0.7 + lift * altitudeAt(s) * 0.62, center.z);
    const ground = Math.cos(elevation) * distance;
    // Direction moyenne de la route autour du véhicule : la caméra ne suit pas chaque virage au degré près.
    const [behind, ahead] = [roadAt(s - 7), roadAt(s + 7)];
    const heading = Math.atan2(ahead.z - behind.z, ahead.x - behind.x);
    // À droite de la route, de trois quarts avant puis arrière, au fil du trajet.
    const angle = heading + lerp(1.02, 2.3, 0.5 - 0.5 * Math.cos(travel * Math.PI * 3 + 0.9)); // 90° = pile sur le côté
    position.set(target.x + Math.cos(angle) * ground, target.y + Math.sin(elevation) * distance, target.z + Math.sin(angle) * ground);
    let reach = distance * 1.36;

    const wide = smooth(overview);
    if (wide > 0) {
      const away = isNarrow ? 238 : 154;
      nextTarget.set(0, 0, 1.5);
      nextPosition.set(away * 0.1, away * 0.86, away * 0.5);
      mixVector(position, position, nextPosition, wide);
      mixVector(target, target, nextTarget, wide);
      reach = lerp(reach, 280, wide);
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
    sun.intensity += chartView * 1.3;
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
    const half = lerp(lerp(distance * 0.72, 46, wide), lerp(12, 24, chartView), close);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 160 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.copy(target);
    // Sur la route, le soleil éclaire toujours la face visible de la trace. Vu de haut, il reste à gauche de la caméra.
    const seen = Math.atan2(position.z - target.z, position.x - target.x) + 0.95;
    const onRoad = heading + 1.98;
    const gap = Math.atan2(Math.sin(seen - onRoad), Math.cos(seen - onRoad));
    const light = onRoad + gap * Math.max(wide, close, chartView);
    sun.position.set(target.x + Math.cos(light) * 34, target.y + 38, target.z + Math.sin(light) * 34);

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
      const { isInside, ...spot } = onScreen(x, 2.5 + world.position.y, z);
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
    scene.background.dispose();
    contact.material.map.dispose();
    contact.material.dispose();
    Object.values(materials).forEach((material) => material.dispose());
    environment.dispose();
    renderer.dispose();
  };

  return { resize, render, labels, dispose, renderer };
};
