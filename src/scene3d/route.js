// src/scene3d/route.js
// Le trajet de l'animation, étape par étape : quel véhicule, quelle hauteur de trace, quelle altitude, à chaque point de la route.
import { EMISSION_FACTORS } from '../utils/journeys';
import { lerp, ROAD_LENGTH, ROAD_START, smooth, span, TRIP_KM } from './curves';

export const ROAD_STOP = ROAD_LENGTH - 1; // le voyage finit juste avant le bord de la terre

// Un trajet d'exemple qui passe par tous les modes. Les distances sont mesurées sur la route de la scène.
const BOUNDS = [ROAD_START, 13.5, 22.5, 35, 61, 70, ROAD_STOP];
const kilometresOf = (length) => (length / (ROAD_STOP - ROAD_START)) * TRIP_KM;

export const LEGS = [
  ['DRIVING', 'Voiture'], ['TRANSIT', 'Bus'], ['TRAIN', 'Train'], ['PLANE', 'Avion'], ['BICYCLING', 'Vélo'], ['WALKING', 'À pied'],
].map(([mode, label], index) => {
  const [from, to] = [BOUNDS[index], BOUNDS[index + 1]];
  const distance = kilometresOf(to - from);
  return { mode, label, from, to, distance, kilos: distance * EMISSION_FACTORS[mode] };
});

export const legOf = (mode) => LEGS.find((leg) => leg.mode === mode);

export const kilometresAt = (s) => kilometresOf(Math.max(0, Math.min(s, ROAD_STOP) - ROAD_START));

export const kilosAt = (s) => LEGS.reduce((total, { from, to, kilos }) => total + kilos * span(s, from, to), 0);

export const TRIP_KILOS = kilosAt(ROAD_STOP);

const MORPH = 2.2; // la transformation commence un peu avant le changement d'étape, et finit un peu après

// Véhicule à la distance s : { from, to, t }. Hors d'une transformation, from et to sont le même mode.
export const vehicleAt = (s) => {
  const next = LEGS.findIndex(({ from }, index) => index > 0 && Math.abs(s - from) < MORPH);
  if (next > 0) return { from: LEGS[next - 1].mode, to: LEGS[next].mode, t: span(s, LEGS[next].from - MORPH, LEGS[next].from + MORPH) };
  const { mode } = LEGS.findLast(({ from }) => s >= from) ?? LEGS[0];
  return { from: mode, to: mode, t: 1 };
};

const FACE = 4.6; // hauteur de la trace pour 1 kg de CO₂ par kilomètre
const BLEND = 0.8; // passage en douceur d'une hauteur à l'autre

export const traceHeightAt = (s) => LEGS.slice(1).reduce(
  (height, { mode, from }) => lerp(height, EMISSION_FACTORS[mode] * FACE, smooth(span(s, from - BLEND, from + BLEND))), EMISSION_FACTORS.DRIVING * FACE
);

// À vélo et à pied il n'y a plus de trace : elle s'arrête à la descente de l'avion.
export const TRACE_END = legOf('BICYCLING').from + BLEND * 0.9;

const CRUISE = 2.6;
const plane = legOf('PLANE');
export const RUNWAYS = [[plane.from + 1, plane.from + 11], [plane.to - 9.5, plane.to]];

// L'avion roule, décolle, puis se pose : altitude à chaque point de la route.
export const altitudeAt = (s) => CRUISE * smooth(span(s, plane.from + 3.6, plane.from + 12.6)) * (1 - smooth(span(s, plane.to - 11, plane.to - 2)));
