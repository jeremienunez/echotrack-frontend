// src/components/home/story.js
// Du défilement à l'image : quelle partie du récit pour quel avancement (0 à 1).
import { lerp, ROAD_START, smooth, span } from '../../scene3d/curves';
import { LEGS, ROAD_STOP } from '../../scene3d/route';

const ROAD = [0.02, 0.6]; // part du récit passée sur la route
const HEAD_START = 0.05; // part de la route parcourue toute seule, à l'arrivée sur la page

// Avancement du récit quand le véhicule passe à la distance s.
const progressAt = (s) => lerp(...ROAD, span((s - ROAD_START) / (ROAD_STOP - ROAD_START), HEAD_START, 1));

// Une étape par mode de transport, puis la carte, la trace qui s'enroule, le mois et l'essai. still : la vue fixe, sans animation.
export const STEPS = [
  { id: 'depart', from: 0, still: 0 },
  ...LEGS.map(({ mode, from, to }, index) => ({
    id: mode, from: index ? progressAt(from) : 0.035, still: progressAt((from + to) / 2 + 0.5),
  })),
  { id: 'carte', from: 0.61, still: 0.69 },
  { id: 'enroule', from: 0.725, still: 0.85 },
  { id: 'mois', from: 0.86, still: 0.94 },
  { id: 'essai', from: 0.95, still: 1 },
];

export const stepAt = (progress) => STEPS.findLastIndex(({ from }) => progress >= from);

// intro (0 à 1) : à l'arrivée sur la page, la voiture démarre toute seule.
export const stateAt = (progress, intro = 1) => ({
  travel: HEAD_START * smooth(intro) + (1 - HEAD_START) * span(progress, ...ROAD),
  overview: span(progress, 0.6, 0.685),
  coil: smooth(span(progress, 0.72, 0.85)),
  bilan: span(progress, 0.86, 0.93),
});

export const roadPlace = ({ travel }) => lerp(ROAD_START, ROAD_STOP, travel);

// Le texte passe au clair quand le ciel devient sombre : voir dusk dans stage.js.
export const isNight = ({ travel }) => travel > 0.8;
