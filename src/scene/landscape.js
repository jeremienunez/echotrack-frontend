// src/scene/landscape.js
// Le paysage du mois : une route par trajet, avec sa trace. Mêmes règles que l'animation d'accueil.
import { intensityOf } from '../utils/journeys';
import { createBrush, mix, project, random } from './iso';
import { CITRON, lightAt, TRACE } from './lights';
import { drawBike, drawCar, drawPlane, drawTrain } from './vehicles';

const MAX_ROADS = 5;
const LENGTH = 13;
const GAP = 1.9;
const FACE = 5;

// L'API ne garde pas le mode de transport : le véhicule dessiné est celui dont l'émission par km est la plus proche.
const vehicleFor = (intensity) => {
  if (intensity === 0) return { draw: drawBike, length: 1.4 };
  if (intensity < 0.14) return { draw: drawTrain, length: 8, scale: 0.42 };
  if (intensity < 0.22) return { draw: drawCar, length: 1.9 };
  return { draw: drawPlane, length: 3.6, scale: 0.7 };
};

const tree = (brush, light, x, y, size) => {
  brush.shadow(x - 0.3, y - 0.2, 0.01, 0.8, 0.5);
  brush.box(x - 0.05, y - 0.05, 0, 0.1, 0.1, 0.3, light.trunk);
  brush.spike(x, y, 0.22, 0.75, size, light.foliage);
};

export const drawLandscape = (ctx, { width, height, dpr = 1 }, { trips, time = 0 }) => {
  const shown = trips.slice(0, MAX_ROADS);
  const roads = Math.max(1, shown.length);
  const depth = roads * GAP + 1.6;
  const light = lightAt(0.14);
  const longest = Math.max(1, ...shown.map(({ distance }) => distance));

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width * dpr, height * dpr);
  const scale = Math.min(width / ((LENGTH + 5 + depth) * 0.87), height / ((LENGTH + 4 + depth) * 0.5 + 3.4));
  const [cx, cy] = project((LENGTH + 1.6) / 2, depth / 2, 0.4);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (width / 2 - cx * scale), dpr * (height / 2 - cy * scale));
  ctx.lineWidth = 0.6 / scale;
  ctx.lineJoin = 'round';

  const brush = createBrush(ctx);
  brush.shade = light.shade;
  brush.box(-1.2, 0, -0.9, LENGTH + 4, depth, 0.6, light.soil);
  brush.box(-1.2, 0, -0.3, LENGTH + 4, depth, 0.3, light.grass);
  for (let index = 5; index >= 0; index -= 1) tree(brush, light, index * 2.9 - 0.4 + random(index), 0.45, 0.9 + random(index + 9) * 0.7);

  for (let index = 0; index < roads; index += 1) {
    const y = 1 + index * GAP;
    brush.flat(-1.2, y, 0.01, LENGTH + 4, 1.15, light.road);
    for (let x = -0.8; x < LENGTH + 2.4; x += 1.2) brush.flat(x, y + 0.55, 0.02, 0.6, 0.05, light.line);

    const trip = shown[index];
    if (trip) {
      const intensity = intensityOf(trip);
      const end = Math.max(0.8, (trip.distance / longest) * (LENGTH - 1));
      if (intensity === 0) {
        for (let x = 0; x < end; x += 0.5) brush.flat(x, y + 0.5, 0.03, 0.26, 0.12, light.line);
      } else {
        const tall = Math.min(1.5, Math.max(0.08, intensity * FACE));
        brush.left(0, y + 0.32, 0.02, 0.5, tall, mix(TRACE, light.shade, 0.4));
        brush.right(0, y + 0.82, 0.02, end, tall, TRACE);
        brush.flat(0, y + 0.32, 0.02 + tall, end, 0.5, mix(TRACE, '#ffffff', 0.32));
      }
      const { draw, scale: size = 1 } = vehicleFor(intensity);
      ctx.save();
      // Le véhicule est réduit autour de l'arrivée de sa trace.
      const [px, py] = project(end, y + 0.14);
      ctx.translate(px, py);
      ctx.scale(size, size);
      ctx.translate(-px, -py);
      if (draw === drawPlane) draw(brush, end, y + 0.4, 0.6, light, time);
      else draw(brush, end, y + (draw === drawBike ? 0.5 : 0.14), light, time);
      ctx.restore();
    } else {
      drawCar(brush, 0.4, y + 0.14, light, time);
      brush.disc(LENGTH - 1.4, y + 0.6, 0.6, 0.3, CITRON);
    }
  }
};
