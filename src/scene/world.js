// src/scene/world.js
// Le ruban Nice – Lyon, découpé en tranches. Tout est calculé à partir du kilomètre : aucune image à charger.
import { mix, random, writeText } from './iso';
import { lightAt, PRUNE, TRACE } from './lights';

export const TRIP_KM = 470; // distance d'exemple, par la route
export const ROAD_LENGTH = 120;
export const SLICE = 2;
export const SLICES = ROAD_LENGTH / SLICE;
const BACK = -7;
const FRONT = 5.6;
const DEPTH = 1.5;

export const toKm = (x) => (x / ROAD_LENGTH) * TRIP_KM;
export const toX = (km) => (km / TRIP_KM) * ROAD_LENGTH;

// Distances approximatives depuis Nice.
const TOWNS = [
  { name: 'Nice', km: 22 }, { name: 'Fréjus', km: 66 }, { name: 'Aix', km: 176 },
  { name: 'Avignon', km: 262 }, { name: 'Valence', km: 370 }, { name: 'Lyon', km: 446 },
];

const cypress = (brush, light, x, y, height) => {
  brush.shadow(x - 0.1, y - 0.1, 0.01, 0.7, 0.3);
  brush.box(x - 0.05, y - 0.05, 0, 0.1, 0.1, 0.25, light.trunk);
  brush.spike(x, y, 0.2, 0.62, height, light.foliage);
};

const palm = (brush, light, x, y, height, time) => {
  const { ctx } = brush;
  const sway = Math.sin(time * 1.3 + x) * 0.06;
  brush.shadow(x - 0.2, y - 0.2, 0.01, 1, 0.7);
  brush.polygon([[x - 0.07, y, 0], [x + 0.09, y, 0], [x + 0.2 + sway, y, height], [x + 0.1 + sway, y, height]], light.trunk);
  const cx = (x + 0.15 + sway + y) * Math.cos(Math.PI / 6);
  const cy = (y - x - 0.15 - sway) * 0.5 - height;
  for (let index = 0; index < 7; index += 1) {
    const angle = Math.PI * (0.98 + (index / 6) * 1.04);
    const reach = 0.95 + random(x + index) * 0.2;
    const tipX = cx + Math.cos(angle) * reach;
    const tipY = cy + Math.sin(angle) * reach * 0.45 + 0.42;
    ctx.fillStyle = index % 2 ? light.foliage : mix(light.foliage, light.grass, 0.35);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + Math.cos(angle) * reach * 0.6, cy - 0.5, tipX, tipY);
    ctx.quadraticCurveTo(cx + Math.cos(angle) * reach * 0.45, cy - 0.12, cx, cy);
    ctx.fill();
  }
};

const pine = (brush, light, x, y, height) => {
  brush.shadow(x - 0.4, y - 0.5, 0.01, 1.3, 1);
  brush.polygon([[x - 0.06, y, 0], [x + 0.08, y, 0], [x + 0.05, y, height], [x - 0.03, y, height]], light.trunk);
  brush.box(x - 0.6, y - 0.6, height, 1.2, 1.2, 0.34, light.foliage, { right: 0.2, left: 0.42 });
  brush.box(x - 0.35, y - 0.35, height + 0.34, 0.75, 0.75, 0.24, mix(light.foliage, light.grass, 0.25), { right: 0.2, left: 0.42 });
};

// Reliefs : une crête continue d'une tranche à l'autre, taillée en facettes. Couples [km, hauteur].
const ESTEREL = [[36, 0], [40, 0.9], [44, 2.1], [48, 1.2], [52, 2.7], [56, 1.7], [60, 3], [64, 1.6], [68, 2.2], [74, 0.7], [78, 0]];
const SAINTE_VICTOIRE = [[128, 0], [146, 1.1], [158, 1.9], [168, 3.3], [178, 3.7], [190, 2.7], [204, 1.5], [220, 0.6], [232, 0]];

const crestAt = (crest, km) => {
  const next = crest.findIndex(([at]) => at >= km);
  if (next <= 0) return 0;
  const [[fromKm, from], [endKm, to]] = [crest[next - 1], crest[next]];
  return from + ((km - fromKm) / (endKm - fromKm)) * (to - from);
};

const ridge = (brush, light, x, crest, { foot, top, color }) => {
  const [near, far] = [crestAt(crest, toKm(x)), crestAt(crest, toKm(x + SLICE))];
  if (near + far === 0) return;
  const jitter = random(x) * 0.3;
  const middle = [x + SLICE * (0.35 + jitter), (foot + top) / 2, (near + far) * (0.2 + jitter * 0.2)];
  const corners = [[x, foot, 0], [x + SLICE, foot, 0], [x + SLICE, top, far], [x, top, near]];
  [0.06, 0.3, 0.16, 0.44].forEach((dark, index) => {
    brush.polygon([corners[index], corners[(index + 1) % 4], middle], mix(color, light.shade, dark * 0.7));
  });
  if (near > 2.4 || far > 2.4) {
    brush.polygon([[x, top, near], [x + SLICE, top, far], [x + SLICE * 0.6, top + 0.5, (near + far) * 0.42]], mix(color, '#ffffff', 0.35));
  }
};

const windows = (brush, light, x, y, z, dx, dz, seed) => {
  const columns = Math.max(1, Math.floor(dx / 0.42));
  const rows = Math.max(1, Math.floor(dz / 0.55));
  const gap = dx / columns;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const lit = random(seed + row * 13 + column * 7) > 0.34;
      brush.right(
        x + column * gap + gap * 0.3, y + 0.004, z + 0.2 + row * 0.55, gap * 0.4, 0.26,
        lit ? light.glass : mix(light.wall, light.shade, 0.5)
      );
    }
  }
};

const house = (brush, light, x, y, dx, dy, dz, seed) => {
  brush.shadow(x - 0.35, y, 0.01, dx + 0.35, dy + 0.3);
  brush.box(x, y, 0, dx, dy, dz, light.wall, { right: 0.12, left: 0.42 });
  windows(brush, light, x, y + dy, 0, dx, dz, seed);
  brush.roof(x - 0.08, y - 0.08, dz, dx + 0.16, dy + 0.16, 0.42, light.roof);
};

const tower = (brush, light, x, y, dx, dy, dz, seed) => {
  brush.shadow(x - 0.5, y, 0.01, dx + 0.5, dy + 0.4);
  brush.box(x, y, 0, dx, dy, dz, mix(light.wall, light.roof, random(seed) * 0.35), { right: 0.16, left: 0.5 });
  windows(brush, light, x, y + dy, 0, dx, dz, seed);
};

// Basilique sur sa colline, au-dessus de Lyon.
const basilica = (brush, light, x, y) => {
  brush.box(x - 1, y - 1, 0, 5.4, 3, 1.4, light.grass);
  brush.box(x, y, 1.4, 3, 1.4, 1.6, light.wall, { right: 0.12, left: 0.44 });
  windows(brush, light, x, y + 1.4, 1.5, 3, 1.4, 4);
  brush.roof(x, y, 3, 3, 1.4, 0.5, light.roof);
  [[-0.1, -0.1], [2.75, -0.1], [-0.1, 1.05], [2.75, 1.05]].forEach(([dx, dy]) => {
    brush.box(x + dx, y + dy, 1.4, 0.42, 0.42, 2.5, light.wall, { right: 0.12, left: 0.44 });
    brush.spike(x + dx + 0.21, y + dy + 0.21, 3.9, 0.5, 0.5, light.roof);
  });
};

const turbine = (brush, light, x, y, time) => {
  const height = 4.4;
  const white = mix(light.wall, '#ffffff', 0.3);
  brush.shadow(x - 0.2, y - 0.2, 0.01, 0.6, 0.4);
  brush.polygon([[x - 0.09, y, 0], [x + 0.09, y, 0], [x + 0.04, y, height], [x - 0.04, y, height]], white);
  for (let blade = 0; blade < 3; blade += 1) {
    const angle = time * 0.9 + x + (blade * Math.PI * 2) / 3;
    const tip = [x + Math.cos(angle) * 1.7, y + 0.05, height + Math.sin(angle) * 1.7];
    const side = [x + Math.cos(angle + 0.35) * 0.4, y + 0.05, height + Math.sin(angle + 0.35) * 0.4];
    brush.polygon([[x, y + 0.05, height], side, tip], white);
  }
};

// Le pont interrompu d'Avignon, qui s'avance dans le Rhône.
const brokenBridge = (brush, light, x) => {
  for (let index = 0; index < 3; index += 1) {
    const y = -6.6 + index * 1.25;
    brush.box(x, y, 0.1, 0.8, 0.4, 0.8, light.wall);
    brush.box(x, y, 0.9, 0.8, 1.25, 0.28, light.wall);
  }
  brush.box(x - 0.1, -5.5, 1.1, 1, 0.8, 0.8, light.wall);
  brush.roof(x - 0.15, -5.55, 1.9, 1.1, 0.9, 0.35, light.roof);
};

// Panneau d'entrée de ville : fond blanc, liseré rouge.
const townSign = (brush, light, x, name, font) => {
  const { ctx } = brush;
  const width = 0.7 + name.length * 0.42;
  const y = 3.3;
  brush.box(x + 0.25, y, 0, 0.09, 0.06, 0.6, light.trunk);
  brush.box(x + width - 0.34, y, 0, 0.09, 0.06, 0.6, light.trunk);
  brush.box(x, y, 0.55, width, 0.1, 0.95, TRACE, { right: 0, left: 0.45 });
  brush.right(x + 0.09, y + 0.105, 0.64, width - 0.18, 0.77, '#fff8f1');
  ctx.save();
  // Le texte est posé dans le plan de la face droite.
  const cos = Math.cos(Math.PI / 6);
  ctx.transform(cos, -0.5, 0, 1, (x + width / 2 + y + 0.11) * cos, (y + 0.11 - x - width / 2) * 0.5 - 1.02);
  ctx.fillStyle = PRUNE;
  writeText(ctx, name, 0.62, font);
  ctx.restore();
};

const isSea = (km) => km < 78;
const isRiver = (km) => km > 246 && km < 470;

const drawGround = (brush, light, x, km, isFirst) => {
  const water = isSea(km) || isRiver(km);
  const shore = isSea(km) ? -3.1 : -4.2;
  const ground = km > 95 && km < 410 ? light.grass : light.ground;

  brush.right(x, FRONT, -DEPTH, SLICE, DEPTH - 0.35, light.soil);
  brush.right(x, FRONT, -0.35, SLICE, 0.35, mix(ground, light.shade, 0.35));
  if (isFirst) {
    brush.left(x, BACK, -DEPTH, FRONT - BACK, DEPTH - 0.35, mix(light.soil, light.shade, 0.35));
    brush.left(x, BACK, -0.35, FRONT - BACK, 0.35, mix(ground, light.shade, 0.55));
  }
  brush.flat(x, water ? shore : BACK, 0, SLICE, FRONT - (water ? shore : BACK), ground);
  if (water) {
    brush.flat(x, BACK, -0.12, SLICE, shore - BACK, light.sea);
    brush.flat(x, shore - 0.16, -0.1, SLICE, 0.18, light.foam);
  }

  // Voie ferrée, puis route.
  brush.flat(x, -2.05, 0.01, SLICE, 1.25, mix(ground, light.soil, 0.4));
  for (let index = 0; index < 4; index += 1) {
    brush.flat(x + 0.12 + index * 0.5, -1.95, 0.02, 0.16, 1.05, light.trunk);
  }
  brush.flat(x, -1.78, 0.04, SLICE, 0.07, light.line);
  brush.flat(x, -1.2, 0.04, SLICE, 0.07, light.line);
  brush.flat(x, -0.45, 0.01, SLICE, 2.15, light.road);
  brush.flat(x, -0.36, 0.02, SLICE, 0.05, light.line);
  brush.flat(x, 1.56, 0.02, SLICE, 0.05, light.line);
};

const drawWaves = (brush, light, x, index, time) => {
  for (let wave = 0; wave < 3; wave += 1) {
    const seed = random(index * 3 + wave);
    const drift = Math.sin(time * 0.7 + seed * 9) * 0.25;
    brush.flat(x + seed * 1.2 + drift, -6.6 + wave * 1.05 + seed * 0.5, -0.1, 0.5, 0.05, mix(light.sea, light.foam, 0.6));
  }
};

const sail = (brush, light, x, time) => {
  const y = -5.4 + Math.sin(time * 0.5 + x) * 0.1;
  brush.box(x, y, -0.1, 0.9, 0.3, 0.16, light.wall);
  brush.polygon([[x + 0.4, y + 0.15, 0.1], [x + 0.95, y + 0.15, 0.2], [x + 0.4, y + 0.15, 1.5]], '#fff8f1');
  brush.polygon([[x + 0.34, y + 0.15, 0.1], [x + 0.02, y + 0.15, 0.18], [x + 0.34, y + 0.15, 1.2]], TRACE);
};

// Décor derrière la route.
const drawBack = (brush, light, x, km, index, time) => {
  const seed = random(index);
  if (isSea(km)) {
    drawWaves(brush, light, x, index, time);
    if (index === 3 || index === 6) sail(brush, light, x, time);
    ridge(brush, light, x, ESTEREL, { foot: -2.45, top: -4.9, color: mix(light.rock, '#d4512f', 0.4) });
    if (km < 38 && index % 2 === 0) palm(brush, light, x + 0.7, -2.6, 1.7 + seed * 0.5, time);
    return;
  }
  ridge(brush, light, x, SAINTE_VICTOIRE, { foot: -3.5, top: -5.6, color: light.rock });
  if (km < 128) {
    if (index % 3 === 0) house(brush, light, x + 0.3, -5.6, 1.5, 1.3, 1, index);
    else pine(brush, light, x + 0.9, -3.2 - seed * 2.6, 1.2 + seed * 0.8);
    return;
  }
  if (km < 232) {
    if (seed > 0.45) cypress(brush, light, x + 0.4 + seed, -2.75, 1.1 + seed * 0.9);
    return;
  }
  if (isRiver(km)) {
    drawWaves(brush, light, x, index, time);
    if (index === 33) brokenBridge(brush, light, x + 0.4);
    if (km > 280 && km < 350 && index % 3 === 0) turbine(brush, light, x + 1, -3.4, time);
    else if (km > 432) tower(brush, light, x + 0.2, -3.9, 1.5, 1.2, 1.6 + seed * 2.6, index);
    else if (km > 350 && index % 2 === 0) cypress(brush, light, x + 0.9, -3.3, 1.2 + seed);
    if (index === 57) basilica(brush, light, x - 0.6, -6.4);
    return;
  }
  if (index % 2 === 0) cypress(brush, light, x + 0.9, -3 - seed * 2, 1.3 + seed);
  else house(brush, light, x + 0.2, -5.4, 1.4, 1.2, 0.9, index);
};

// Décor devant la route : toujours bas, pour ne jamais cacher la trace.
const drawFront = (brush, light, x, km, index, time) => {
  const seed = random(index + 100);
  if (km < 40) {
    if (index % 2 === 1) house(brush, light, x + 0.2, 3.8, 1.5, 1.2, 0.7 + seed * 0.6, index);
    else palm(brush, light, x + 1, 4.6, 1.3, time);
    return;
  }
  if (km < 95) {
    if (index % 2 === 0) pine(brush, light, x + 0.9, 4.2, 0.7);
    return;
  }
  if (km > 180 && km < 250) {
    // Rangs de lavande.
    for (let row = 0; row < 4; row += 1) {
      brush.box(x, 2.6 + row * 0.75, 0, SLICE, 0.38, 0.26, light.crop, { right: 0.2, left: 0.4 });
    }
    return;
  }
  if (km > 290 && km < 410) {
    // Vignes en terrasses.
    for (let row = 0; row < 3; row += 1) {
      for (let vine = 0; vine < 3; vine += 1) {
        brush.box(x + 0.15 + vine * 0.66, 2.7 + row, 0, 0.36, 0.2, 0.34, light.foliage);
      }
    }
    return;
  }
  if (km > 420) {
    if (index % 2 === 0) tower(brush, light, x + 0.3, 3.9, 1.4, 1.2, 0.8 + seed * 0.8, index + 40);
    return;
  }
  if (index % 3 === 0) cypress(brush, light, x + 1, 4 + seed, 1);
  else if (index % 3 === 1) house(brush, light, x + 0.2, 3.9, 1.3, 1.1, 0.7, index);
};

const signs = new Map(TOWNS.map(({ name, km }) => [Math.floor(toX(km) / SLICE), name]));

// between : dessine ce qui roule (traces, véhicules) entre le décor du fond et celui de devant.
export const drawSlice = (brush, index, { time, isFirst, font, between }) => {
  const x = index * SLICE;
  const km = toKm(x + SLICE / 2);
  const light = lightAt(km / TRIP_KM);
  brush.shade = light.shade;
  drawGround(brush, light, x, km, isFirst);
  drawBack(brush, light, x, km, index, time);
  if (random(index + 7) > 0.4) brush.flat(x + 0.5, 0.58, 0.02, 0.9, 0.06, light.line);
  between?.(light);
  brush.shade = light.shade;
  if (signs.has(index)) townSign(brush, light, x, signs.get(index), font);
  else drawFront(brush, light, x, km, index, time);
};

// Nuages posés à plat, loin derrière la route.
export const drawClouds = (brush, light, from, to, time) => {
  for (let index = Math.floor(from / 9); index <= to / 9; index += 1) {
    const seed = random(index + 60);
    const x = index * 9 + seed * 4 + Math.sin(time * 0.12 + index) * 0.8;
    const [y, z] = [-10.5 - seed * 3, 0.5 + seed * 3.5];
    const color = mix(light.cloud, light.skyTop, 0.28);
    brush.shade = light.skyTop;
    brush.box(x, y, z, 3.4 + seed * 1.6, 1.5, 0.42, color, { right: 0.25, left: 0.5 });
    brush.box(x + 0.8, y + 0.2, z + 0.42, 1.7, 1, 0.4, color, { right: 0.25, left: 0.5 });
  }
};
