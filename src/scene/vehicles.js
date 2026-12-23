// src/scene/vehicles.js
// Véhicules dessinés avec le pinceau isométrique. « x » est l'arrière du véhicule, là où s'arrête sa trace.
import { CITRON, PRUNE, TRACE } from './lights';
import { mix } from './iso';

const TIRE = '#1b0e1a';

const wheel = (brush, x, y, z, radius, hub = '#fff3e4') => {
  brush.disc(x, y, z, radius, TIRE);
  brush.disc(x, y, z, radius * 0.45, hub);
};

export const drawCar = (brush, x, y, light, time) => {
  const bounce = Math.sin(time * 9) * 0.012;
  const z = 0.16 + bounce;
  brush.shadow(x - 0.05, y - 0.02, 0.01, 2, 1, 0.4);
  brush.box(x, y, z, 1.9, 0.88, 0.32, CITRON, { right: 0.12, left: 0.38 });
  // Habitacle : quatre pans vitrés et un toit.
  const base = z + 0.32;
  const top = base + 0.36;
  const [rear, front] = [x + 0.22, x + 1.5];
  const [roofRear, roofFront] = [x + 0.5, x + 1.12];
  brush.polygon([[rear, y + 0.06, base], [rear, y + 0.82, base], [roofRear, y + 0.74, top], [roofRear, y + 0.14, top]], mix(light.glass, PRUNE, 0.45));
  brush.polygon([[rear, y + 0.84, base], [front, y + 0.84, base], [roofFront, y + 0.74, top], [roofRear, y + 0.74, top]], mix(light.glass, PRUNE, 0.15));
  brush.polygon([[x + 0.82, y + 0.85, base], [x + 0.9, y + 0.85, base], [x + 0.88, y + 0.745, top], [x + 0.8, y + 0.745, top]], mix(CITRON, PRUNE, 0.12));
  brush.flat(roofRear, y + 0.14, top, roofFront - roofRear, 0.6, CITRON);
  brush.polygon([[roofFront, y + 0.14, top], [roofFront, y + 0.74, top], [front, y + 0.84, base], [front, y + 0.06, base]], mix(light.glass, '#ffffff', 0.35));
  brush.left(x - 0.005, y + 0.06, z + 0.14, 0.18, 0.1, TRACE);
  brush.left(x - 0.005, y + 0.64, z + 0.14, 0.18, 0.1, TRACE);
  wheel(brush, x + 0.42, y + 0.9, 0.18, 0.2);
  wheel(brush, x + 1.46, y + 0.9, 0.18, 0.2);
};

export const drawTrain = (brush, x, y, light) => {
  const white = '#fff6ef';
  brush.shadow(x, y, 0.02, 7.8, 0.9, 0.35);
  // De l'avant vers l'arrière : le wagon le plus proche recouvre le suivant.
  const nose = x + 6.5;
  brush.box(nose, y, 0.2, 0.35, 0.8, 0.78, white, { right: 0.08, left: 0.4 });
  brush.polygon([[nose + 0.35, y + 0.8, 0.2], [nose + 1.5, y + 0.66, 0.2], [nose + 1.42, y + 0.6, 0.42], [nose + 0.35, y + 0.8, 0.98]], mix(white, light.shade, 0.1));
  brush.polygon([[nose + 0.35, y, 0.98], [nose + 0.35, y + 0.8, 0.98], [nose + 1.42, y + 0.6, 0.42], [nose + 1.42, y + 0.2, 0.42]], white);
  brush.polygon([[nose + 0.62, y + 0.14, 0.86], [nose + 0.62, y + 0.66, 0.86], [nose + 0.95, y + 0.6, 0.68], [nose + 0.95, y + 0.2, 0.68]], PRUNE);
  [4.36, 2.18, 0].forEach((offset) => {
    const start = x + offset;
    brush.box(start, y, 0.2, 2.1, 0.8, 0.78, white, { right: 0.08, left: 0.4 });
    brush.right(start, y + 0.81, 0.26, 2.1, 0.12, TRACE);
    for (let index = 0; index < 5; index += 1) {
      brush.right(start + 0.16 + index * 0.38, y + 0.81, 0.55, 0.26, 0.22, mix(light.glass, PRUNE, 0.3));
    }
  });
};

export const drawPlane = (brush, x, y, z, light, time) => {
  const white = '#fff6ef';
  const lift = z + Math.sin(time * 1.6) * 0.12;
  brush.shadow(x + 0.4, y - 1.3, 0.02, 1.3, 3.4, 0.16);
  // Aile du fond, fuselage, dérive, puis l'aile proche par-dessus.
  brush.polygon([[x + 1.9, y, lift + 0.2], [x + 2.7, y, lift + 0.2], [x + 1.5, y - 2.3, lift + 0.3], [x + 1.1, y - 2.3, lift + 0.3]], mix(white, light.shade, 0.12));
  brush.polygon([[x, y + 0.1, lift + 0.42], [x + 0.55, y + 0.1, lift + 0.42], [x + 0.25, y - 0.75, lift + 0.5], [x + 0.02, y - 0.75, lift + 0.5]], mix(white, light.shade, 0.12));
  brush.box(x + 0.2, y, lift, 3.1, 0.5, 0.5, white, { right: 0.1, left: 0.4 });
  brush.polygon([[x + 3.3, y, lift + 0.5], [x + 3.3, y + 0.5, lift + 0.5], [x + 3.95, y + 0.3, lift + 0.16], [x + 3.95, y + 0.2, lift + 0.16]], white);
  brush.polygon([[x + 3.3, y + 0.5, lift + 0.5], [x + 3.3, y + 0.5, lift], [x + 3.95, y + 0.3, lift + 0.16]], mix(white, light.shade, 0.16));
  for (let index = 0; index < 7; index += 1) {
    brush.right(x + 0.7 + index * 0.35, y + 0.51, lift + 0.24, 0.15, 0.13, PRUNE);
  }
  brush.polygon([[x + 0.1, y + 0.25, lift + 0.5], [x + 0.95, y + 0.25, lift + 0.5], [x + 0.3, y + 0.25, lift + 1.3], [x - 0.05, y + 0.25, lift + 1.3]], CITRON);
  brush.polygon([[x, y + 0.4, lift + 0.42], [x + 0.55, y + 0.4, lift + 0.42], [x + 0.25, y + 1.25, lift + 0.5], [x + 0.02, y + 1.25, lift + 0.5]], white);
  brush.polygon([[x + 1.8, y + 0.5, lift + 0.12], [x + 2.6, y + 0.5, lift + 0.12], [x + 1.4, y + 2.8, lift + 0.2], [x + 1, y + 2.8, lift + 0.2]], white);
};

export const drawBike = (brush, x, y, light, time) => {
  const { ctx } = brush;
  const pedal = time * 7;
  brush.shadow(x, y - 0.05, 0.01, 1.3, 0.3, 0.35);
  const at = (dx, z) => [x + dx, y, z];
  const line = (points, color, width) => {
    ctx.save();
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.beginPath();
    points.forEach((point, index) => {
      const px = (point[0] + point[1]) * Math.cos(Math.PI / 6);
      const py = (point[1] - point[0]) * 0.5 - point[2];
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  };
  const ring = (dx) => line(
    Array.from({ length: 21 }, (_, index) => {
      const angle = (index / 20) * Math.PI * 2;
      return at(dx + Math.cos(angle) * 0.28, 0.29 + Math.sin(angle) * 0.28);
    }),
    TIRE,
    0.07
  );
  ring(0.28);
  ring(1.12);
  const foot = at(0.62 + Math.cos(pedal) * 0.1, 0.28 + Math.sin(pedal) * 0.1);
  line([at(0.28, 0.29), at(0.62, 0.28), at(0.98, 0.66), at(0.45, 0.62), at(0.28, 0.29)], CITRON, 0.08);
  line([at(1.12, 0.29), at(0.98, 0.72), at(1.08, 0.78)], CITRON, 0.08);
  line([at(0.45, 0.8), at(0.78, 0.62), foot], PRUNE, 0.14);
  line([at(0.45, 0.82), at(0.72, 1.24), at(1.04, 0.82)], TRACE, 0.17);
  const [hx, hy] = [(x + 0.82 + y) * Math.cos(Math.PI / 6), (y - x - 0.82) * 0.5 - 1.46];
  ctx.fillStyle = '#e9b08c';
  ctx.beginPath();
  ctx.arc(hx, hy, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CITRON;
  ctx.beginPath();
  ctx.arc(hx, hy - 0.03, 0.18, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
};
