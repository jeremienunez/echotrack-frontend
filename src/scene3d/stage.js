// src/scene3d/stage.js
// La scène Three.js : un pays clair et lisse, un véhicule qui se transforme en chemin, et une seule chose en couleur vive, la trace de CO₂.
import {
  AmbientLight, Color, DataTexture, DirectionalLight, Fog, Group, HemisphereLight, LinearFilter, Mesh, MeshBasicMaterial, NeutralToneMapping,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SpotLight, SRGBColorSpace, Vector3, WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PANTONE, PRUNE } from '../theme/colors';
import { createRibbon, createSections, createUnfolding, fillRibbon, lerp, ROAD_LENGTH, ROAD_START, roadAt, smooth, span, STOPS } from './curves';
import { createMaterials } from './materials';
import { altitudeAt, LEGS, ROAD_STOP, TRACE_END, traceHeightAt, TRIP_KILOS, vehicleAt } from './route';
import { createRidge } from './relief';
import { kilosOn, peakPlace, profileOf, ridgeHeight, slopeAt, summitOf } from './ridge';
import { createSettings, QUIET } from './settings';
import { mesh, toGeometry } from './shapes';
import { createMorph, createVehicles } from './vehicles';
import { beside, createPin, createWorld } from './world';

// Le ciel, du haut vers l'horizon.
const SKY = [[PANTONE.argile, '#e6e2dc'], ['#9b8891', '#cdbcbf'], ['#1a0d16', PRUNE[800]]];
const SKY_ROWS = 32;

const TRACE_WIDTH = 0.5;
const RINGS = 420;
const RIDGE = { length: 28, width: 2.1 }; // une crête, dans le graphique des mois
const GAP = 3; // entre deux crêtes
const UNIT = 0.13; // hauteur de 1 kg dans le graphique
const LEG_SIDE = 8.2; // place des annotations d'étape, vues d'en haut
const TALLEST = 12; // hauteur au-delà de laquelle le graphique se tasse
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

// Une crête par mois, la plus récente devant. Celle du mois en cours n'est pas là : c'est la trace elle-même qui la dessine.
const createChart = (materials, months) => {
  const chart = new Group();
  const depth = (months.length - 1) * GAP;
  chart.add(mesh(
    new RoundedBoxGeometry(RIDGE.length + 3, 0.5, depth + 4.5, 5, 0.24), materials.road, [0, -0.25, -depth / 2], { cast: false, receive: true }
  ));
  const ridges = months.slice(0, -1).map(({ trips }, index) => {
    const ridge = createRidge(materials.column, RIDGE);
    ridge.object.position.z = (index - months.length + 1) * GAP;
    ridge.shape(profileOf(trips), UNIT);
    chart.add(ridge.object);
    return ridge.object;
  });
  return { chart, ridges, depth };
};

const mixVector = (target, from, to, t) => target.copy(from).lerp(to, t);

// Arrive un peu trop loin, puis revient : les pièces du nouveau véhicule se déplient avec du ressort.
const spring = (t) => 1 + 2.3 * (t - 1) ** 3 + 1.3 * (t - 1) ** 2;

/**
 * Crée la scène dans un canvas. render(state) dessine une image :
 * travel (0 à 1), overview, unfold, bilan (0 à 1), shiftX et shiftY (décalage du sujet à l'écran), time, zoom,
 * trip ({ kilos, name }, le trajet ajouté au dernier mois ; par défaut, celui de l'animation).
 * months : [{ month, trips }], voir ridge.js. tripPlace : la date du trajet dans le dernier mois, de 0 à 1.
 * Le véhicule, le décor et la hauteur de la trace ne dépendent que de travel : tout se rejoue dans les deux sens.
 */
export const createStage = ({ canvas, context, months, tripPlace, isLight = false }) => {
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

  const sectionOf = createSections(TRACE_WIDTH, 0.16);
  const ribbon = createRibbon(RINGS, sectionOf(1).points.length);
  const traceGeometry = toGeometry(ribbon);
  const trace = new Mesh(traceGeometry, materials.trace);
  trace.castShadow = true;
  trace.receiveShadow = true;
  trace.frustumCulled = false;
  scene.add(trace);

  const { unfold: unfoldTrace } = createUnfolding(RINGS, { to: TRACE_END, length: RIDGE.length });
  const { chart, ridges, depth } = createChart(materials, months);
  scene.add(chart);
  const lastTrips = months.at(-1).trips;
  const highest = Math.max(...months.map(({ trips }) => summitOf(profileOf(trips)).kilos));

  const size = { width: 1, height: 1 };
  let showsMonths = false;
  let showsLegs = false;
  let showsPeak = false;
  let tripShown = { kilos: TRIP_KILOS, name: '' };
  let spread = 1; // sur téléphone, les crêtes s'écartent pour laisser la place aux noms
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

  // La trace suit la route, puis se déplie : elle devient la crête du mois, avec un pic à la date du trajet.
  const updateTrace = ({ s, unfold, trips }) => {
    const end = Math.min(s + 0.1, TRACE_END);
    trace.visible = end > ROAD_START + 0.4;
    if (!trace.visible) return;
    const ground = GROUND - 0.01;
    const placeOf = (ring) => lerp(ROAD_START, end, ring / (RINGS - 1));
    if (unfold === 0) {
      fillRibbon(ribbon, (ring) => sectionOf(traceHeightAt(placeOf(ring))), (ring) => {
        const place = placeOf(ring);
        return { ...roadAt(place), y: ground + altitudeAt(place) };
      });
    } else {
      const frames = unfoldTrace({ t: unfold, ground, base: 0, riseAt: altitudeAt });
      const change = smooth(unfold);
      const talls = Float32Array.from({ length: RINGS }, (_, ring) => (
        lerp(traceHeightAt(placeOf(ring)), ridgeHeight(kilosOn(trips, ring / (RINGS - 1)), UNIT * fit), change)
      ));
      const step = lerp(end - ROAD_START, RIDGE.length, unfold) / (RINGS - 1);
      const wide = lerp(1, RIDGE.width / TRACE_WIDTH, change);
      fillRibbon(ribbon, (ring) => sectionOf(talls[ring]), (ring) => (
        { ...frames[ring], wide, slope: slopeAt((index) => talls[index], ring, RINGS, step) * change }
      ));
    }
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
    spread = width < height ? 1.9 : 1.2;
    chart.scale.z = spread;
  };

  const render = (state) => {
    const { travel = 0, overview = 0, unfold = 0, bilan = 0, shiftX = 0, shiftY = 0, time = 0, zoom = 1 } = state;
    const isNarrow = size.width < size.height;
    const s = lerp(ROAD_START, ROAD_STOP, travel);
    const { from, to, t } = vehicleAt(s);
    const change = from === to ? 1 : smooth(t);
    const [before, now] = [vehicles[from], vehicles[to]];
    const altitude = altitudeAt(s);
    const dusk = smooth(span(travel, 0.66, 0.94));

    // Le trajet du dernier mois peut changer : son pic monte ou descend. Un très long trajet tasse tout le graphique.
    tripShown = { ...tripShown, ...state.trip };
    const trips = [...lastTrips, { place: tripPlace, kilos: tripShown.kilos }];
    fit = Math.min(1, TALLEST / (UNIT * Math.max(highest, summitOf(profileOf(trips)).kilos)));

    updateTrace({ s, unfold, trips });
    updateVehicle({ s, time, from, to, t, isVisible: unfold < 0.02 });
    pins.forEach((pin, index) => {
      pin.position.y = 0.75 + Math.sin(time * 1.8 + index) * 0.08;
      pin.rotation.y = time * 0.5;
    });

    // Le monde s'efface sous la trace qui se déplie.
    const sink = smooth(span(unfold, 0, 0.55));
    world.position.y = -sink * 26;
    world.visible = sink < 0.99;
    chart.visible = unfold > 0.55;
    chart.position.y = (1 - smooth(span(unfold, 0.55, 1))) * -14;
    ridges.forEach((ridge, index) => {
      const start = (ridges.length - 1 - index) * 0.12;
      const grow = smooth(span(bilan, start, start + 0.5)) * fit;
      ridge.visible = grow > 0.01;
      ridge.scale.y = Math.max(0.01, grow);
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
    beam.intensity = altitude > 0.1 || unfold > 0 ? 0 : dusk * 22;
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
    showsLegs = overview > 0.85 && unfold < 0.03;
    if (wide > 0) {
      const away = isNarrow ? 238 : 154;
      nextTarget.set(0, 0, 1.5);
      nextPosition.set(away * 0.1, away * 0.86, away * 0.5);
      mixVector(position, position, nextPosition, wide);
      mixVector(target, target, nextTarget, wide);
      reach = lerp(reach, 280, wide);
    }
    // Les crêtes, vues d'un peu à droite et d'en haut : chacune dépasse derrière la suivante.
    const close = smooth(span(unfold, 0.05, 0.95));
    showsMonths = bilan > 0.75;
    showsPeak = unfold > 0.98;
    if (close > 0) {
      const back = isNarrow ? 2.6 : 1.22;
      nextTarget.set(isNarrow ? -3.4 : -1.5, 2.2, (-depth / 2) * spread);
      nextPosition.set(nextTarget.x + (isNarrow ? 15 : 24) * back, nextTarget.y + 27 * back, nextTarget.z + 70 * back);
      mixVector(position, position, nextPosition, close);
      mixVector(target, target, nextTarget, close);
      reach = lerp(reach, isNarrow ? 300 : 170, close);
      sun.intensity += close * 1.9;
    }
    scene.fog.near = reach * 0.95;
    scene.fog.far = reach * 2.1;
    camera.position.copy(position);
    camera.lookAt(target);
    camera.setViewOffset(size.width, size.height, -shiftX * size.width, -shiftY * size.height, size.width, size.height);
    camera.updateProjectionMatrix();

    // L'ombre ne couvre que ce que l'on regarde : elle reste nette.
    const half = lerp(lerp(distance * 0.72, 46, wide), isNarrow ? 32 : 24, close);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 160 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.copy(target);
    // Sur la route, le soleil éclaire toujours la face visible de la trace. Vu de haut, il reste à gauche de la caméra.
    const seen = Math.atan2(position.z - target.z, position.x - target.x) + 0.95;
    const onRoad = heading + 1.98;
    const gap = Math.atan2(Math.sin(seen - onRoad), Math.cos(seen - onRoad));
    const light = onRoad + gap * Math.max(wide, close);
    sun.position.set(target.x + Math.cos(light) * 34, target.y + 38, target.z + Math.sin(light) * 34);

    renderer.render(scene, camera);
  };

  // Place des textes à l'écran, en pixels : les villes le long de la route, les étapes, puis les mois et le pic du trajet.
  const onScreen = (x, y, z) => {
    projected.set(x, y, z).project(camera);
    return {
      x: ((projected.x + 1) / 2) * size.width,
      y: ((1 - projected.y) / 2) * size.height,
      isInside: Math.abs(projected.x) < 1.05 && Math.abs(projected.y) < 1.05,
    };
  };

  const peakLabel = () => {
    const trips = [...lastTrips, { place: tripPlace, kilos: tripShown.kilos }];
    const place = peakPlace(tripPlace);
    const top = ridgeHeight(kilosOn(trips, place), UNIT * fit) + 0.4;
    const { isInside, ...spot } = onScreen((place - 0.5) * RIDGE.length, top, 0);
    return { ...spot, name: tripShown.name, kilos: tripShown.kilos, kind: 'peak', isVisible: showsPeak && isInside };
  };

  // kind : town (une ville), leg (une étape et ses kilos, vue d'en haut), month (un mois et son total), peak (le pic du trajet).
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
    ...months.map(({ month, trips }, index) => {
      const isLast = index === months.length - 1;
      const kilos = trips.reduce((sum, trip) => sum + trip.kilos, isLast ? tripShown.kilos : 0);
      const { isInside, ...spot } = onScreen(-RIDGE.length / 2 - 0.9, 0.3, (index - months.length + 1) * GAP * spread);
      return { ...spot, name: month, kilos, kind: 'month', isVisible: showsMonths && isInside };
    }),
    peakLabel(),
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
