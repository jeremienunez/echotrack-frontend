// src/scene/demo.js
// Trajets de démonstration de la page d'accueil, toujours annoncés comme tels à l'écran.
// Les émissions passent par le calcul de l'application : rien n'est écrit à la main.
import { calculateEmissions, formatMonth } from '../utils/journeys';

// Du plus ancien des six derniers mois au mois en cours : [départ, arrivée, km, mode].
const TRIPS = [
  [['Nice', 'Marseille', 200, 'DRIVING'], ['Nice', 'Cannes', 33, 'DRIVING'], ['Nice', 'Toulon', 150, 'DRIVING'], ['Nice', 'Lyon', 470, 'TRAIN']],
  [['Nice', 'Gênes', 195, 'DRIVING'], ['Nice', 'Aix', 176, 'DRIVING'], ['Nice', 'Monaco', 21, 'DRIVING'], ['Nice', 'Marseille', 200, 'TRAIN']],
  [['Nice', 'Lyon', 470, 'DRIVING'], ['Nice', 'Antibes', 22, 'DRIVING'], ['Nice', 'Toulon', 150, 'DRIVING']],
  [['Nice', 'Aix', 176, 'TRAIN'], ['Cannes', 'Fréjus', 38, 'DRIVING'], ['Nice', 'Toulon', 150, 'DRIVING'], ['Nice', 'Monaco', 21, 'BICYCLING']],
  [['Nice', 'Marseille', 200, 'DRIVING'], ['Nice', 'Lyon', 470, 'TRAIN'], ['Nice', 'Villefranche', 7, 'BICYCLING']],
  [['Nice', 'Antibes', 22, 'DRIVING'], ['Nice', 'Toulon', 150, 'DRIVING'], ['Nice', 'Monaco', 21, 'BICYCLING'], ['Nice', 'Lyon', 470, 'DRIVING']],
];

const now = new Date();
const monthOf = (index) => new Date(now.getFullYear(), now.getMonth() - (TRIPS.length - 1 - index), 1);

export const DEMO_JOURNEYS = TRIPS.flatMap((trips, index) => trips.map(([startLocation, endLocation, distance, mode], order) => ({
  id: `demo-${index}-${order}`,
  startLocation,
  endLocation,
  distance,
  startTime: monthOf(index).toISOString(),
  emissionsCo2: calculateEmissions(distance, mode),
})));

// Pour l'animation : le dernier trajet du mois en cours est celui qu'on vient de suivre, il s'ajoute à la fin.
export const DEMO_MONTHS = TRIPS.map((trips, index) => ({
  month: formatMonth(monthOf(index)),
  layers: (index === TRIPS.length - 1 ? trips.slice(0, -1) : trips)
    .map(([, , distance, mode]) => calculateEmissions(distance, mode))
    .filter((kg) => kg > 0),
}));
