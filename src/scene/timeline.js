// src/scene/timeline.js
// Du défilement à l'image : quelle partie du récit pour quel avancement (0 à 1).
import { easeInOut, lerp, span } from './iso';

export const STEPS = [
  { id: 'depart', from: 0 },
  { id: 'note', from: 0.055 },
  { id: 'trace', from: 0.22 },
  { id: 'modes', from: 0.4 },
  { id: 'surface', from: 0.595 },
  { id: 'pli', from: 0.72 },
  { id: 'mois', from: 0.86 },
];

export const stepAt = (progress) => STEPS.findLastIndex(({ from }) => progress >= from);

// Place du véhicule à l'écran : à droite du titre d'abord, puis au centre, à gauche du panneau de commande.
// Sur un écran étroit : sous le titre, puis remonté au-dessus du panneau.
export const anchorAt = (progress, isNarrow) => {
  const t = easeInOut(span(progress, 0.035, 0.1));
  return isNarrow ? { anchorX: 0.5, anchorY: lerp(0.78, 0.47, t) } : { anchorX: lerp(0.66, 0.46, t), anchorY: 0.6 };
};

export const stateAt = (progress) => ({
  travel: lerp(0, 0.02, span(progress, 0, 0.055)) + 0.98 * span(progress, 0.055, 0.57),
  overview: span(progress, 0.585, 0.68),
  fold: span(progress, 0.71, 0.85),
  bilan: easeInOut(span(progress, 0.86, 0.97)),
});
