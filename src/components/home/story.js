// src/components/home/story.js
// Du défilement à l'image : quelle partie du récit pour quel avancement (0 à 1).
import { smooth, span } from '../../scene3d/curves';

export const STEPS = [
  { id: 'depart', from: 0, still: 0 },
  { id: 'trace', from: 0.05, still: 0.18 },
  { id: 'modes', from: 0.27, still: 0.36 },
  { id: 'carte', from: 0.52, still: 0.63 },
  { id: 'enroule', from: 0.67, still: 0.84 },
  { id: 'mois', from: 0.86, still: 1 },
];

const ROAD = [0.03, 0.5]; // part du récit passée sur la route

export const stepAt = (progress) => STEPS.findLastIndex(({ from }) => progress >= from);

// Part du trajet déjà parcourue, pour les compteurs.
export const travelledAt = (progress) => span(progress, ...ROAD);

// intro (0 à 1) : à l'arrivée sur la page, la voiture démarre toute seule.
export const stateAt = (progress, intro = 1) => ({
  travel: 0.05 * smooth(intro) + 0.95 * travelledAt(progress),
  overview: span(progress, 0.51, 0.61),
  coil: smooth(span(progress, 0.65, 0.84)),
  bilan: span(progress, 0.86, 0.97),
});

// Le texte passe au clair quand le ciel devient sombre : voir dusk dans stage.js.
export const isNight = ({ travel }) => travel > 0.8;
