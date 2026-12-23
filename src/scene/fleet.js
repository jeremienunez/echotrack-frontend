// src/scene/fleet.js
// Les six derniers mois de l'entreprise, en colonnes 2,5D. Illustration du bandeau : le graphique lisible est en dessous.
import { createBrush, mix, project, writeText } from './iso';
import { CITRON, TRACE } from './lights';

const GAP = 3.3;
const COLUMN = 2;
const TALLEST = 5.2;

export const drawFleet = (ctx, { width, height, dpr = 1 }, { months, font }) => {
  const last = months.length - 1;
  const highest = Math.max(1, ...months.map(({ emissions }) => emissions));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width * dpr, height * dpr);

  const length = last * GAP + COLUMN;
  const scale = Math.min(width / ((length + 7) * 0.9), height / ((length + 7) * 0.5 + TALLEST * 0.8));
  const [cx, cy] = project(length / 2, 1.4, 1.5);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (width / 2 - cx * scale), dpr * (height / 2 - cy * scale));
  ctx.lineWidth = 0.6 / scale;
  ctx.lineJoin = 'round';

  const brush = createBrush(ctx);
  brush.shade = '#120714';
  brush.box(-1.2, -1, -0.6, length + 2.4, 4.9, 0.58, '#4d2b4b', { right: 0.3, left: 0.5 });
  for (let index = last; index >= 0; index -= 1) {
    const { month, emissions } = months[index];
    const x = index * GAP;
    const tall = Math.max(0.05, (emissions / highest) * TALLEST);
    brush.shadow(x - 0.7, 0, 0.01, COLUMN + 0.7, COLUMN + 0.4, 0.4);
    const color = index === last ? CITRON : TRACE;
    brush.box(x, 0, 0, COLUMN, COLUMN, tall, mix(color, '#ffffff', 0.08), { right: 0.1, left: 0.42 });
    ctx.save();
    const cos = Math.cos(Math.PI / 6);
    ctx.transform(cos, -0.5, cos, 0.5, (x + COLUMN / 2 + 2.9) * cos, (2.9 - x - COLUMN / 2) * 0.5);
    ctx.fillStyle = '#ffe6cf';
    writeText(ctx, month, 0.8, font);
    ctx.restore();
  }
};
