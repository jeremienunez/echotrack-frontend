// src/scene3d/stage.js
// La scène Three.js : un pays clair et lisse, un véhicule qui se transforme en chemin, et une seule chose en couleur vive, la trace de CO₂.
import {
  AmbientLight, Color, DataTexture, DirectionalLight, Fog, Group, HemisphereLight, LinearFilter, Mesh, MeshBasicMaterial, NeutralToneMapping,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SpotLight, SRGBColorSpace, Vector3, WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PANTONE, PRUNE } from '../theme/colors';
import { createRibbon, createWinding, fillRibbon, lerp, ROAD_LENGTH, ROAD_START, roadAt, roundedSection, smooth, span, STOPS } from './curves';
import { createMaterials } from './materials';
import { altitudeAt, LEGS, ROAD_STOP, TRACE_END, traceHeightAt, TRIP_KILOS, vehicleAt } from './route';
import { createSettings, QUIET } from './settings';
import { cylinder, mesh } from './shapes';
import { createMorph, createVehicles } from './vehicles';
import { beside, createPin, createWorld, toGeometry } from './world';

// Le ciel, du haut vers l'horizon.
const SKY = [[PANTONE.argile, '#e6e2dc'], ['#9b8891', '#cdbcbf'], ['#1a0d16', PRUNE[800]]];
const SKY_ROWS = 32;

const TRACE_WIDTH = 0.5;
const RINGS = 420;
const GAP = 6.4; // entre deux colonnes de mois
const SECTION_STEPS = 4;
const LEG_SIDE = 8.2; // place des annotations d'étape, vues d'en haut
const TALLEST = 13; // hauteur au-delà de laquelle le graphique se tasse
const GROUND = 0.07; // dessus de la chaussée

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

// Arrive un peu trop loin, puis revient : les pièces du nouveau véhicule se déplient avec du ressort.
const spring = (t) => 1 + 2.3 * (t - 1) ** 3 + 1.3 * (t - 1) ** 2;

/**
 * Crée la scène dans un canvas. render(state) dessine une image :
 * travel (0 à 1), overview, coil, bilan (0 à 1), shiftX et shiftY (décalage du sujet à l'écran), time, zoom,
 * tripKilos (le trajet posé sur le dernier mois ; par défaut, celui de l'animation).
 * Le véhicule, le décor et la hauteur de la trace ne dépendent que de travel : tout se rejoue dans les deux sens.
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
  const world = createWorld(materials, QUIET);
  world.add(createSettings(materials));
  scene.add(world);

  const vehicles = createVehicles(materials);
  const morph = createMorph(vehicles, materials.vehicle);
  const contact = createContactShadow();
  world.add(morph.object, contact);
  Object.values(vehicles).forEach(({ object, followers }) => world.add(object, ...followers.map((follower) => follower.object)));

  const pins = [[ROAD_START - 2, 2.2], [ROAD_LENGTH + 2.6, -2.1]].map(([s, side]) => {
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
  const { wind, height: coilHeight } = createWinding(RINGS, { to: TRACE_END, heightAt: traceHeightAt });
  const kgHeight = coilHeight / TRIP_KILOS;
  const { chart, columns } = createChart(materials, months, kgHeight);
  scene.add(chart);
  const lastBase = columns.at(-1)?.height ?? 0;

  const size = { width: 1, height: 1 };
  let showsMonths = false;
  let showsLegs = false;
  let tripShown = TRIP_KILOS;
  let fit = 1; // un très long trajet tasse tout le graphique, pour qu'il reste entier à l'écran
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

  // Contours de la trace, un par hauteur : ils servent d'une image à l'autre.
  const sections = new Map();
  const sectionOf = (tall) => {
    const key = Math.round(tall * 200);
    if (!sections.has(key)) {
      const height = Math.max(0.005, key / 200);
      sections.set(key, { points: roundedSection(TRACE_WIDTH, height, 0.16, SECTION_STEPS), middle: height / 2 });
    }
    return sections.get(key);
  };

  const updateTrace = ({ s, coil }) => {
    const end = Math.min(s + 0.1, TRACE_END);
    trace.visible = end > ROAD_START + 0.4;
    if (!trace.visible) return;
    const ground = GROUND - 0.01;
    const frames = coil === 0 ? null : wind({ t: coil, ground, base: lastBase, riseAt: altitudeAt });
    const placeOf = (ring) => lerp(ROAD_START, end, ring / (RINGS - 1));
    fillRibbon(ribbon, (ring) => sectionOf(traceHeightAt(placeOf(ring))), (ring) => {
      const place = placeOf(ring);
      return frames ? frames[ring] : { ...roadAt(place), y: ground + altitudeAt(place) };
    });
    traceGeometry.attributes.position.needsUpdate = true;
    traceGeometry.attributes.normal.needsUpdate = true;
  };

  // Pose un objet long de length sur la route : il s'aligne sur la corde entre ses deux bouts.
  const pose = (object, { at, length, height, climb = 0, scale = 1 }) => {
    const [back, ahead] = [roadAt(at), roadAt(at + Math.max(1.2, length))];
    object.position.set(back.x, height, back.z);
    object.rotation.set(0, -Math.atan2(ahead.z - back.z, ahead.x - back.x), climb, 'YZX');
    object.scale.setScalar(scale);
  };

  // Transformation : les pièces de l'ancien véhicule rentrent dans la coque, la coque change de forme, les nouvelles pièces sortent.
  const updateVehicle = ({ s, time, from, to, t, isVisible }) => {
    const isMorphing = from !== to;
    const change = isMorphing ? smooth(span(t, 0.18, 0.78)) : 1;
    const [before, after] = [vehicles[from], vehicles[to]];
    const blend = (key) => lerp(before[key], after[key], change);
    const altitude = altitudeAt(s);
    const climb = Math.atan((altitudeAt(s + 1) - altitudeAt(s - 1)) / 2);
    const place = {
      at: s + blend('offset'),
      length: blend('length'),
      height: blend('base') + altitude + Math.sin(time * 1.4) * 0.05 * Math.min(1, altitude) + (isMorphing ? Math.sin(t * Math.PI) * 0.4 : 0),
      climb: climb > 0 ? climb : climb * 0.45,
    };
    Object.entries(vehicles).forEach(([mode, { object, details, shell, heart, animate, followers }]) => {
      const folded = mode === from && isMorphing ? 1 - smooth(span(t, 0.04, 0.58)) : 0;
      const presence = mode === to ? (isMorphing ? Math.max(0, spring(span(t, 0.42, 0.98))) : 1) : folded;
      const isShown = isVisible && presence > 0.01 && (mode === from || t > 0.42);
      object.visible = isShown;
      followers.forEach((follower) => { follower.object.visible = isShown; });
      if (!isShown) return;
      animate(s, time, altitude);
      shell.visible = !isMorphing;
      details.scale.setScalar(presence);
      details.position.copy(heart).multiplyScalar(1 - presence);
      pose(object, place);
      followers.forEach(({ object: car, offset, length }) => pose(car, {
        at: lerp(place.at, s + offset, presence), length, height: vehicles[mode].base, scale: presence,
      }));
    });
    morph.object.visible = isVisible && isMorphing;
    if (morph.object.visible) {
      morph.shape(from, to, change);
      pose(morph.object, place);
    }
    contact.visible = isVisible;
    pose(contact, { at: place.at + place.length / 2, length: 0, height: GROUND + 0.035 });
    contact.scale.set(place.length * 1.35, 1, blend('width') * 1.7);
    contact.material.opacity = 0.5 * blend('shade') * (1 - Math.min(1, altitude)) * (isMorphing ? 1 - Math.sin(t * Math.PI) * 0.4 : 1);
  };

  const resize = (width, height, dpr) => {
    Object.assign(size, { width, height });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
  };

  const render = (state) => {
    const { travel = 0, overview = 0, coil = 0, bilan = 0, shiftX = 0, shiftY = 0, time = 0, zoom = 1, tripKilos = TRIP_KILOS } = state;
    const isNarrow = size.width < size.height;
    const s = lerp(ROAD_START, ROAD_STOP, travel);
    const { from, to, t } = vehicleAt(s);
    const change = from === to ? 1 : smooth(t);
    const [before, now] = [vehicles[from], vehicles[to]];
    const altitude = altitudeAt(s);
    const dusk = smooth(span(travel, 0.66, 0.94));

    updateTrace({ s, coil });
    updateVehicle({ s, time, from, to, t, isVisible: coil < 0.02 });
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

    // Le trajet du dernier mois peut changer : sa colonne s'étire, posée sur les autres trajets du mois.
    tripShown = tripKilos;
    fit = Math.min(1, TALLEST / (lastBase + tripShown * kgHeight));
    chart.scale.y = fit;
    const stretch = coil > 0.999 ? (tripShown / TRIP_KILOS) * fit : 1;
    trace.scale.y = Math.max(0.002, stretch);
    trace.position.y = lastBase * fit - lastBase * stretch;

    // Lumière : le jour tombe avec la route.
    paintSky(dusk);
    sun.intensity = lerp(2.3, 0.7, dusk);
    sky.intensity = lerp(0.95, 0.14, dusk);
    glow.intensity = lerp(0, 0.6, dusk);
    scene.environmentIntensity = lerp(0.32, 0.13, dusk);
    materials.window.emissiveIntensity = lerp(0, 1.5, dusk);
    materials.lamp.emissiveIntensity = lerp(0.15, 2.4, dusk);
    materials.trace.emissiveIntensity = lerp(0.1, 0.42, dusk);
    beam.intensity = altitude > 0.1 || coil > 0 ? 0 : dusk * 22;
    if (beam.intensity) {
      const front = s + now.offset + now.length;
      const [lampAt, aim] = [roadAt(front), roadAt(front + 4)];
      beam.position.set(lampAt.x, 0.62, lampAt.z);
      beam.target.position.set(aim.x, 0, aim.z);
    }

    // Suivre le véhicule, en tournant lentement autour de lui.
    const center = roadAt(s + lerp(before.center, now.center, change));
    const distance = (lerp(before.view, now.view, change) * (isNarrow ? 1.2 : 1)) / zoom;
    const elevation = lerp(0.42, 0.56, smooth(travel));
    target.set(center.x, 0.7 + altitude * 0.72, center.z);
    const ground = Math.cos(elevation) * distance;
    // Direction moyenne de la route autour du véhicule : la caméra ne suit pas chaque virage au degré près.
    const [behind, ahead] = [roadAt(s - 7), roadAt(s + 7)];
    const heading = Math.atan2(ahead.z - behind.z, ahead.x - behind.x);
    // À droite de la route, de trois quarts avant puis arrière, au fil du trajet.
    const angle = heading + lerp(1.02, 2.3, 0.5 - 0.5 * Math.cos(travel * Math.PI * 3 + 0.9)); // 90° = pile sur le côté
    position.set(target.x + Math.cos(angle) * ground, target.y + Math.sin(elevation) * distance, target.z + Math.sin(angle) * ground);
    let reach = distance * 1.36;

    const wide = smooth(overview);
    showsLegs = overview > 0.85 && coil < 0.03;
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
      nextTarget.set(middle + (isNarrow ? 1 : 0), isNarrow ? 0 : 3, 0);
      nextPosition.set(middle + (isNarrow ? 62 : 18), isNarrow ? 64 : 32, isNarrow ? 156 : 92);
      mixVector(position, position, nextPosition, chartView);
      mixVector(target, target, nextTarget, chartView);
      reach = lerp(reach, isNarrow ? 270 : 160, chartView);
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

  // kind : town (une ville), leg (une étape et ses kilos, vue d'en haut), month (un mois et son total).
  const labels = () => [
    ...STOPS.map(({ name, s }) => {
      const { x, z } = beside(s, -2.6);
      const { isInside, ...spot } = onScreen(x, 2.5 + world.position.y, z);
      const isNear = position.distanceTo(nextTarget.set(x, 0, z)) < scene.fog.near * 1.15;
      return { ...spot, name, kind: 'town', isVisible: world.visible && world.position.y > -1 && isInside && isNear };
    }),
    ...LEGS.map(({ label, kilos, from, to }) => {
      // Du côté intérieur de la courbe, juste à côté de la terre : rien ne passe derrière le texte.
      const { x, z } = beside((from + to) / 2, LEG_SIDE);
      const { isInside, ...spot } = onScreen(x, 0, z);
      return { ...spot, name: label, kilos, kind: 'leg', isVisible: showsLegs && isInside };
    }),
    ...months.map(({ month, layers }, index) => {
      const isLast = index === months.length - 1;
      const kilos = layers.reduce((sum, kg) => sum + kg, isLast ? tripShown : 0);
      const { isInside, ...spot } = onScreen((index - months.length + 1) * GAP, kilos * kgHeight * fit + 0.5, 0);
      return { ...spot, name: month, kilos, kind: 'month', isVisible: chart.visible && showsMonths && isInside };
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
