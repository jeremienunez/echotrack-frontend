// src/data/demo.js
// Trajets de démonstration de la page d'accueil, toujours annoncés comme tels à l'écran.
// Les émissions passent par le calcul de l'application : rien n'est écrit à la main.
import { calculateEmissions, formatMonth, placeInMonth, toPeaks } from '../utils/journeys';

// Du plus ancien des six derniers mois au mois en cours : [jour, départ, arrivée, km, mode].
const TRIPS = [
  [[4, 'Nice', 'Marseille', 200, 'DRIVING'], [11, 'Nice', 'Cannes', 33, 'DRIVING'], [19, 'Nice', 'Toulon', 150, 'DRIVING'], [27, 'Nice', 'Lyon', 470, 'TRAIN']],
  [[3, 'Nice', 'Gênes', 195, 'DRIVING'], [10, 'Nice', 'Aix', 176, 'DRIVING'], [18, 'Nice', 'Monaco', 21, 'DRIVING'], [26, 'Nice', 'Marseille', 200, 'TRAIN']],
  [[8, 'Nice', 'Lyon', 470, 'DRIVING'], [16, 'Nice', 'Antibes', 22, 'DRIVING'], [25, 'Nice', 'Toulon', 150, 'DRIVING']],
  [[5, 'Nice', 'Aix', 176, 'TRAIN'], [13, 'Cannes', 'Fréjus', 38, 'DRIVING'], [21, 'Nice', 'Toulon', 150, 'DRIVING'], [28, 'Nice', 'Monaco', 21, 'BICYCLING']],
  [[9, 'Nice', 'Marseille', 200, 'DRIVING'], [18, 'Nice', 'Lyon', 470, 'TRAIN'], [26, 'Nice', 'Villefranche', 7, 'BICYCLING']],
  [[5, 'Nice', 'Antibes', 22, 'DRIVING'], [11, 'Nice', 'Toulon', 150, 'DRIVING'], [14, 'Nice', 'Monaco', 21, 'BICYCLING'], [17, 'Nice', 'Lyon', 470, 'DRIVING']],
];

const now = new Date();
const dateOf = (index, day) => new Date(now.getFullYear(), now.getMonth() - (TRIPS.length - 1 - index), day);

export const DEMO_JOURNEYS = TRIPS.flatMap((trips, index) => trips.map(([day, startLocation, endLocation, distance, mode], order) => ({
  id: `demo-${index}-${order}`,
  startLocation,
  endLocation,
  distance,
  startTime: dateOf(index, day).toISOString(),
  emissionsCo2: calculateEmissions(distance, mode),
})));

// Pour l'animation : le dernier trajet du mois en cours est celui qu'on vient de suivre, il s'ajoute à la fin, à sa date.
export const DEMO_MONTHS = TRIPS.map((trips, index) => ({
  month: formatMonth(dateOf(index, 1)),
  trips: toPeaks(trips.map(([day, , , distance, mode]) => ({
    startTime: dateOf(index, day), emissionsCo2: calculateEmissions(distance, mode),
  }))).slice(0, index === TRIPS.length - 1 ? -1 : undefined),
}));
export const DEMO_TRIP_PLACE = placeInMonth(DEMO_JOURNEYS.at(-1).startTime);
