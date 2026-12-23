// src/scene/journey.js
// Met en scène le ruban : caméra, traces, véhicules, puis le pliage de la trace en bilan mensuel.
// Aucune dépendance au navigateur : la fonction reçoit un contexte 2D et un état, et dessine une image.
import { EMISSION_FACTORS } from '../utils/journeys';
import { clamp, createBrush, easeBack, easeInOut, easeOut, lerp, mix, project, span, writeText } from './iso';
import { CITRON, lightAt, TRACE } from './lights';
import { drawBike, drawCar, drawPlane, drawTrain } from './vehicles';
import { drawClouds, drawSlice, ROAD_LENGTH, SLICE, SLICES } from './world';

const START = 3.2;
const END = 113;
const FACE = 5; // hauteur du trait, en cases, pour 1 kg de CO₂ par kilomètre
const PIECES = 12;

// Chaque mode a sa voie. L'épaisseur du trait vers le spectateur ne porte aucune information.
const LANES = {
  DRIVING: { y: 0.42, z: 0.02, depth: 0.5 },
  TRAIN: { y: -1.72, z: 0.06, depth: 0.5 },
  PLANE: { y: 0.3, z: 3.4, depth: 0.42 },
  BICYCLING: { y: 1.24, z: 0.02, depth: 0.1 },
};

export const SCENE_MODES = Object.keys(LANES);
const heightOf = (mode) => EMISSION_FACTORS[mode] * FACE;

const drawVehicle = (brush, mode, x, light, time) => {
  if (mode === 'DRIVING') drawCar(brush, x, 0.24, light, time);
  if (mode === 'TRAIN') drawTrain(brush, x, -1.86, light);
  if (mode === 'PLANE') drawPlane(brush, x, 0.28, LANES.PLANE.z + 0.4, light, time);
  if (mode === 'BICYCLING') drawBike(brush, x, 1.28, light, time);
};

// Portion de trace entre deux abscisses. Un mode sans émission ne laisse qu'un pointillé au sol.
const drawTrace = (brush, mode, from, to, { height, time, light, capStart }) => {
  const { y, z, depth } = LANES[mode];
  if (to <= from) return;
  if (heightOf(mode) === 0) {
    for (let x = Math.ceil(from * 2) / 2; x < to; x += 0.5) brush.flat(x, y, 0.03, 0.26, depth, TRACE);
    return;
  }
  if (height <= 0.01) return;
  if (capStart) brush.left(from, y, z, depth, height, mix(TRACE, light.shade, 0.4));
  brush.right(from, y + depth, z, to - from, height, TRACE);
  // Reflets qui filent vers l'avant, au rythme du véhicule.
  const phase = (time * 2.4) % 4;
  for (let x = Math.floor(from / 4) * 4 + phase - 4; x < to; x += 4) {
    const [left, right] = [Math.max(from, x), Math.min(to, x + 0.9)];
    if (right > left) brush.right(left, y + depth + 0.002, z + height * 0.2, right - left, height * 0.14, mix(TRACE, '#ffffff', 0.45));
  }
  brush.flat(from, y, z + height, to - from, depth, mix(TRACE, '#ffffff', 0.32));
};

const drawPin = (brush, x, y, height, color, time) => {
  const { ctx } = brush;
  const lift = height + Math.sin(time * 2.2) * 0.07;
  brush.shadow(x - 0.25, y - 0.12, 0.03, 0.5, 0.25, 0.35);
  const [px, py] = project(x, y, lift);
  ctx.fillStyle = mix(color, brush.shade, 0.12);
  ctx.beginPath();
  ctx.moveTo(px - 0.36, py + 0.1);
  ctx.quadraticCurveTo(px - 0.1, py + 0.6, px, py + 1.05);
  ctx.quadraticCurveTo(px + 0.1, py + 0.6, px + 0.36, py + 0.1);
  ctx.fill();
  brush.ball(x, y, lift, 0.44, color);
  ctx.fillStyle = '#fff8f1';
  ctx.beginPath();
  ctx.arc(px, py, 0.17, 0, Math.PI * 2);
  ctx.fill();
};

const drawSky = (ctx, width, height, light, travel, night) => {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, light.skyTop);
  sky.addColorStop(1, mix(light.skyLow, '#1b0e1a', night * 0.75));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const size = Math.min(width, height);
  // Étoiles, visibles à la nuit tombée.
  const stars = span(travel, 0.82, 0.98);
  if (stars > 0) {
    ctx.fillStyle = '#ffe9d6';
    for (let index = 0; index < 60; index += 1) {
      ctx.globalAlpha = stars * (0.25 + ((index * 37) % 50) / 90);
      const radius = 0.7 + (index % 3) * 0.5;
      ctx.beginPath();
      ctx.arc(((index * 197.3) % 1000) / 1000 * width, (((index * 91.7) % 1000) / 1000) * height * 0.62, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Le soleil descend pendant la route, puis la lune prend sa place.
  const set = easeInOut(span(travel, 0.1, 0.8));
  ctx.fillStyle = light.sun;
  ctx.globalAlpha = 1 - span(travel, 0.76, 0.84);
  ctx.beginPath();
  ctx.arc(width * lerp(0.82, 0.3, set), height * lerp(0.2, 0.62, set), size * lerp(0.13, 0.2, set), 0, Math.PI * 2);
  ctx.fill();
  // Sur un écran étroit, le texte occupe toute la largeur du ciel : pas de lune.
  if (width < 760) {
    ctx.globalAlpha = 1;
    return;
  }
  // Croissant : un demi-cercle, refermé par un arc plus creux.
  ctx.globalAlpha = span(travel, 0.9, 0.98) * (1 - night);
  const [mx, my, radius] = [width * 0.5, height * 0.2, size * 0.06];
  ctx.beginPath();
  ctx.arc(mx, my, radius, 1.257, 5.026);
  ctx.arc(mx + radius * 0.52, my, radius * 0.974, 4.494, 1.789, true);
  ctx.fill();
  ctx.globalAlpha = 1;
};

const MONTH_GAP = 3.7;
const COLUMN = 2.2;
const KG = 0.05; // hauteur d'une colonne pour 1 kg

const layerColor = (index) => mix(TRACE, index % 2 ? '#ffffff' : '#8f1f3f', index % 2 ? 0.16 : 0.18);

const drawMonths = (brush, months, { progress, drawFold, font }) => {
  const { ctx } = brush;
  const last = months.length - 1;
  brush.shade = '#120714';
  ctx.save();
  ctx.globalAlpha *= easeOut(span(progress, 0, 0.3));
  brush.box(-1.4, -1.6, -0.7, last * MONTH_GAP + COLUMN + 2.8, 5.6, 0.68, '#4d2b4b', { right: 0.3, left: 0.5 });
  ctx.restore();
  // De la plus lointaine à la plus proche.
  for (let index = last; index >= 0; index -= 1) {
    const { month, layers } = months[index];
    const grow = easeOut(span(progress, 0.12 + index * 0.07, 0.42 + index * 0.07));
    const x = index * MONTH_GAP;
    let z = 0;
    if (grow > 0) {
      brush.shadow(x - 0.8, 0, 0.01, COLUMN + 0.8, COLUMN + 0.5, 0.4 * grow);
      layers.forEach((kg, layer) => {
        const height = kg * KG * grow;
        brush.box(x, 0, z, COLUMN, COLUMN, Math.max(0.02, height - 0.05), layerColor(layer), { right: 0.05, left: 0.46 });
        z += height;
      });
    }
    if (index === last) drawFold(x, z);
    if (grow > 0) {
      ctx.save();
      ctx.globalAlpha *= grow;
      const cos = Math.cos(Math.PI / 6);
      ctx.transform(cos, -0.5, cos, 0.5, (x + COLUMN / 2 + 3.05) * cos, (3.05 - x - COLUMN / 2) * 0.5);
      ctx.fillStyle = '#ffe9d6';
      writeText(ctx, month, 0.82, font);
      ctx.restore();
    }
  }
};

/**
 * Dessine une image de l'animation.
 * travel : avancement du trajet (0 à 1). mode, previousMode, swap : mode choisi, mode quitté, transition (0 à 1).
 * intro : montée du décor au chargement. overview : recul de la caméra. fold : pliage de la trace.
 * anchorX, anchorY : place du véhicule à l'écran (0 à 1), quand un texte occupe le reste.
 * bilan : arrivée dans le graphique des mois. time : secondes, pour les mouvements d'ambiance.
 */
export const drawJourney = (ctx, { width, height, dpr = 1 }, state) => {
  const {
    travel = 0, mode = 'DRIVING', previousMode = mode, swap = 1, intro = 1, overview = 0, fold = 0, bilan = 0,
    time = 0, months = [], tripKg = 0, font = 'sans-serif', anchorX, anchorY,
  } = state;
  const isNarrow = width < 760;
  const light = lightAt(travel);
  const position = lerp(START, END, travel);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawSky(ctx, width, height, light, travel, easeInOut(fold));

  // Trois cadrages : suivre le véhicule, voir tout le trajet, voir les mois.
  const follow = {
    x: position + (isNarrow ? 2.4 : 2), z: 0.6,
    scale: clamp(Math.min(width / (isNarrow ? 12.5 : 25), height / (isNarrow ? 20 : 17)), 20, 74),
    ax: anchorX ?? (isNarrow ? 0.5 : 0.66), ay: anchorY ?? (isNarrow ? 0.62 : 0.6),
  };
  const whole = {
    x: ROAD_LENGTH / 2, z: 0,
    scale: Math.min(width / (ROAD_LENGTH * 0.866 + (isNarrow ? 14 : 22)), height / (ROAD_LENGTH * 0.5 + (isNarrow ? 40 : 18))),
    ax: isNarrow ? 0.5 : 0.52, ay: isNarrow ? 0.6 : 0.56,
  };
  const pile = {
    x: ROAD_LENGTH / 2, z: 5.4,
    scale: Math.min(width / (isNarrow ? 13 : 24), height / (isNarrow ? 27 : 19)),
    ax: isNarrow ? 0.5 : 0.64, ay: isNarrow ? 0.6 : 0.52,
  };
  const chart = {
    x: ((months.length - 1) * MONTH_GAP + COLUMN) / 2, z: 1.6,
    scale: Math.min(width / (isNarrow ? 27 : 44), height / (isNarrow ? 30 : 22)),
    ax: isNarrow ? 0.46 : 0.66, ay: isNarrow ? 0.64 : 0.52,
  };
  const blend = (from, to, t) => Object.fromEntries(Object.keys(from).map((key) => [key, lerp(from[key], to[key], t)]));
  let camera = blend(follow, whole, easeInOut(overview));
  camera = blend(camera, pile, easeInOut(span(fold, 0.15, 0.9)));

  const applyCamera = ({ x, z, scale, ax, ay }) => {
    const [cx, cy] = project(x, 0, z);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (width * ax - cx * scale), dpr * (height * ay - cy * scale));
    ctx.lineWidth = 0.6 / scale;
    return { cx, cy };
  };

  const brush = createBrush(ctx);
  ctx.lineJoin = 'round';
  const { cx, cy } = applyCamera(camera);

  // Le décor.
  const reach = (isNarrow ? 9 : 15) + overview * ROAD_LENGTH;
  const halfWidth = width / camera.scale;
  const halfHeight = height / camera.scale;
  const heightNow = { [mode]: heightOf(mode) * easeOut(swap) };
  if (previousMode !== mode) heightNow[previousMode] = heightOf(previousMode) * (1 - easeOut(swap));

  if (travel < 0.97 && overview < 0.5) {
    ctx.save();
    ctx.globalAlpha = (1 - span(travel, 0.86, 0.96)) * (1 - overview * 2) * 0.9;
    drawClouds(brush, light, position - 30, position + 40, time);
    ctx.restore();
  }

  const sunk = span(fold, 0, 0.45);
  if (sunk < 1) {
    const isShown = (index) => {
      const [px, py] = project(index * SLICE + 1, 0);
      return Math.abs(px - cx) < halfWidth + 8 && Math.abs(py - cy) < halfHeight + 8;
    };
    for (let index = SLICES - 1; index >= 0; index -= 1) {
      const x = index * SLICE;
      const arrival = span(position + reach * intro - x, 0, 6);
      if (arrival > 0 && isShown(index)) {
        const leave = easeInOut(span(sunk, (index / SLICES) * 0.5, (index / SLICES) * 0.5 + 0.5));
        ctx.save();
        ctx.globalAlpha = clamp(arrival * 2) * (1 - leave);
        ctx.translate(0, (1 - easeBack(arrival)) * 5 + leave * 16);
        drawSlice(brush, index, {
          time,
          font,
          isFirst: index === 0,
          between: (sliceLight) => {
            if (fold > 0) return;
            if (index === 1) drawPin(brush, START - 0.5, 0.65, 2.1, TRACE, time);
            if (index === Math.floor((END + 3.4) / SLICE)) drawPin(brush, END + 3.4, 0.65, 2.1, CITRON, time + 1);
            Object.keys(heightNow).forEach((key) => {
              drawTrace(brush, key, Math.max(START, x), Math.min(position + 0.15, x + SLICE), {
                height: heightNow[key], time, light: sliceLight, capStart: x <= START,
              });
            });
            if (index !== Math.floor(position / SLICE)) return;
            if (previousMode !== mode && swap < 0.5) {
              ctx.save();
              ctx.globalAlpha *= 1 - swap * 2;
              ctx.translate(0, -easeOut(swap * 2) * 1.6);
              drawVehicle(brush, previousMode, position, sliceLight, time);
              ctx.restore();
            }
            const enter = previousMode === mode ? 1 : span(swap, 0.35, 1);
            if (enter > 0) {
              ctx.save();
              ctx.globalAlpha *= clamp(enter * 2);
              ctx.translate(0, -(1 - easeBack(enter)) * 1.8);
              drawVehicle(brush, mode, position, sliceLight, time);
              ctx.restore();
            }
          },
        });
        ctx.restore();
      }
    }
  }
  if (fold === 0) return;

  // La trace se découpe en morceaux qui s'empilent : même surface, autre forme.
  const pieceLength = (END - START) / PIECES;
  const fullHeight = Math.max(0.08, heightOf(mode));
  const lane = LANES[mode];
  const pileX = ROAD_LENGTH / 2 - pieceLength / 2;
  brush.shade = '#3a1235';
  const pieces = Array.from({ length: PIECES }, (_, index) => {
    const t = easeInOut(span(fold, 0.22 + index * 0.035, 0.52 + index * 0.035));
    return {
      t,
      x: lerp(START + index * pieceLength, pileX, t),
      y: lerp(lane.y, 0, t),
      z: lerp(lane.z, index * fullHeight, t) + Math.sin(t * Math.PI) * 5,
      depth: lerp(lane.depth, 1.6, t),
    };
  });

  const drawPiece = (piece, index, length, tall) => brush.box(
    piece.x, piece.y, piece.z, length, piece.depth, tall, layerColor(index), { right: 0, left: 0.46 }
  );

  if (bilan === 0) {
    // Les morceaux encore posés sur la route sont plus loin que la pile quand leur abscisse est plus grande.
    pieces.map((piece, index) => ({ piece, index }))
      .sort((a, b) => (b.piece.x - a.piece.x) || (a.piece.z - b.piece.z))
      .forEach(({ piece, index }) => drawPiece(piece, index, pieceLength, fullHeight - 0.05 * piece.t));
    return;
  }

  // Enfin la pile rejoint la colonne de son mois.
  const settle = easeInOut(span(bilan, 0, 0.75));
  const target = blend({ ...pile, x: pileX + pieceLength / 2 }, chart, settle);
  // Pendant le raccord, les deux repères se confondent : la pile garde sa place à l'écran.
  const from = { x: pileX + pieceLength / 2, z: pile.z };
  applyCamera({ ...target, x: lerp(from.x, chart.x, settle), z: target.z });
  const shift = lerp(from.x - chart.x, 0, settle);
  ctx.save();
  const [sx, sy] = project(shift, 0);
  ctx.translate(sx, sy);
  drawMonths(brush, months, {
    progress: bilan,
    font,
    drawFold: (x, z) => {
      const t = settle;
      const tall = tripKg * KG;
      const startX = chart.x - pieceLength / 2;
      const boxHeight = lerp(PIECES * fullHeight, tall, t);
      brush.shade = '#3a1235';
      for (let index = 0; index < PIECES; index += 1) {
        const slab = boxHeight / PIECES;
        brush.box(
          lerp(startX, x, t), 0, lerp(0, z, t) + Math.sin(t * Math.PI) * 3 + index * slab,
          lerp(pieceLength, COLUMN, t), lerp(1.6, COLUMN, t), Math.max(0.02, slab - lerp(0.05, 0, t)),
          mix(layerColor(index), CITRON, t), { right: 0.05, left: 0.4 }
        );
      }
    },
  });
  ctx.restore();
};
