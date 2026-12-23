// src/scene/iso.js
// Petit moteur de dessin en 2,5D (projection isométrique) sur un canvas 2D, sans dépendance.
// Repère : x suit la route (vers le haut à droite de l'écran), y vient vers le spectateur, z monte.

const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const lerp = (from, to, t) => from + (to - from) * t;
export const easeOut = (t) => 1 - (1 - t) ** 3;
export const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2);
// Dépasse un peu l'arrivée puis revient, comme une pièce qu'on pose.
export const easeBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
// Avancement de 0 à 1 entre deux bornes.
export const span = (value, start, end) => clamp((value - start) / (end - start));

export const project = (x, y, z = 0) => [(x + y) * COS, (y - x) * SIN - z];

const channels = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));

const mixes = new Map();
export const mix = (from, to, t) => {
  const step = Math.round(clamp(t) * 32);
  const key = `${from}${to}${step}`;
  let color = mixes.get(key);
  if (!color) {
    const target = channels(to);
    color = `#${channels(from)
      .map((value, index) => Math.round(lerp(value, target[index], step / 32)).toString(16).padStart(2, '0'))
      .join('')}`;
    // Le nombre de teintes est borné par les pas ci-dessus, la purge évite seulement qu'il s'accumule.
    if (mixes.size > 4000) mixes.clear();
    mixes.set(key, color);
  }
  return color;
};

// Même suite à chaque dessin : le décor ne bouge pas d'une image à l'autre.
export const random = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

// Le texte est écrit en grand puis réduit : à moins d'un pixel, les navigateurs arrondissent l'espacement des lettres.
export const writeText = (ctx, text, size, font) => {
  ctx.scale(size / 100, size / 100);
  ctx.font = `800 expanded 100px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 5);
};

// Pinceau : dessine des volumes dans le repère isométrique. « shade » est la couleur des ombres du moment.
export const createBrush = (ctx) => {
  const brush = { shade: '#6b2a4a', ctx };

  const trace = (points) => {
    ctx.beginPath();
    points.forEach(([x, y, z], index) => {
      const [px, py] = project(x, y, z);
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
  };

  // Le trait de même couleur ferme les coutures entre deux faces voisines.
  const paint = (color) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.fill();
    ctx.stroke();
  };

  brush.polygon = (points, color) => {
    trace(points);
    paint(color);
  };

  brush.flat = (x, y, z, dx, dy, color) => brush.polygon(
    [[x, y, z], [x + dx, y, z], [x + dx, y + dy, z], [x, y + dy, z]],
    color
  );

  // Face tournée vers la droite (côté y) et face tournée vers la gauche (côté x).
  brush.right = (x, y, z, dx, dz, color) => brush.polygon(
    [[x, y, z], [x + dx, y, z], [x + dx, y, z + dz], [x, y, z + dz]],
    color
  );
  brush.left = (x, y, z, dy, dz, color) => brush.polygon(
    [[x, y, z], [x, y + dy, z], [x, y + dy, z + dz], [x, y, z + dz]],
    color
  );

  brush.box = (x, y, z, dx, dy, dz, color, { right = 0.22, left = 0.5 } = {}) => {
    brush.left(x, y, z, dy, dz, mix(color, brush.shade, left));
    brush.right(x, y + dy, z, dx, dz, mix(color, brush.shade, right));
    brush.flat(x, y, z + dz, dx, dy, color);
  };

  // Toit à deux pans, faîtage parallèle à la route.
  brush.roof = (x, y, z, dx, dy, height, color) => {
    const middle = y + dy / 2;
    brush.polygon([[x, y, z], [x + dx, y, z], [x + dx, middle, z + height], [x, middle, z + height]], mix(color, '#ffffff', 0.12));
    brush.polygon([[x, y + dy, z], [x + dx, y + dy, z], [x + dx, middle, z + height], [x, middle, z + height]], mix(color, brush.shade, 0.1));
    brush.polygon([[x, y, z], [x, y + dy, z], [x, middle, z + height]], mix(color, brush.shade, 0.5));
  };

  // Volume pointu à base carrée : cyprès, rochers, clochers.
  brush.spike = (x, y, z, size, height, color, lean = 0) => {
    const half = size / 2;
    const top = [x + lean, y, z + height];
    brush.polygon([[x - half, y - half, z], [x - half, y + half, z], top], mix(color, brush.shade, 0.5));
    brush.polygon([[x - half, y + half, z], [x + half, y + half, z], top], mix(color, brush.shade, 0.12));
  };

  brush.ball = (x, y, z, radius, color) => {
    const [px, py] = project(x, y, z);
    ctx.fillStyle = mix(color, brush.shade, 0.42);
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px + radius * 0.24, py - radius * 0.24, radius * 0.98, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Disque vertical posé sur une face droite : roues, pales, phares.
  brush.disc = (x, y, z, radius, color) => {
    const points = Array.from({ length: 16 }, (_, index) => {
      const angle = (index / 16) * Math.PI * 2;
      return [x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius];
    });
    brush.polygon(points, color);
  };

  brush.shadow = (x, y, z, dx, dy, alpha = 0.22) => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    brush.flat(x, y, z, dx, dy, brush.shade);
    ctx.restore();
  };

  return brush;
};
