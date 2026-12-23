// src/utils/journeys.js
// Calculs sur les trajets. Un trajet a la forme renvoyée par l'API (GET /api/journeys) :
// { id, startTime, endTime, distance (km), duration (minutes), emissionsCo2 (kg), startLocation, endLocation }.

// kg de CO₂ par km, valeurs d'origine du projet.
export const EMISSION_FACTORS = {
  DRIVING: 0.185,
  TRANSIT: 0.089,
  TRAIN: 0.089,
  PLANE: 0.25,
  WALKING: 0,
  BICYCLING: 0,
};

export const TRAVEL_MODES = [
  { value: 'DRIVING', label: 'En voiture' },
  { value: 'TRANSIT', label: 'Transport en commun' },
  { value: 'WALKING', label: 'À pied' },
  { value: 'BICYCLING', label: 'À vélo' },
  { value: 'TRAIN', label: 'Train' },
  { value: 'PLANE', label: 'Avion' },
];

const round = (value) => Math.round(value * 100) / 100;

export const calculateEmissions = (distance, travelMode) => round(distance * EMISSION_FACTORS[travelMode]);

const sumEmissions = (journeys) => round(journeys.reduce((total, { emissionsCo2 }) => total + emissionsCo2, 0));

// offset : 0 pour le mois de « now », 1 pour le mois précédent, etc.
const journeysOfMonth = (journeys, now, offset = 0) => {
  const start = new Date(now.getFullYear(), now.getMonth() - offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() - offset + 1, 1);
  return journeys.filter(({ startTime }) => {
    const date = new Date(startTime);
    return date >= start && date < end;
  });
};

export const totalEmissions = sumEmissions;

export const countThisMonth = (journeys, now = new Date()) => journeysOfMonth(journeys, now).length;

// Évolution des émissions par rapport au mois précédent, en % (négative quand elles baissent). null quand il n'y a rien à comparer.
export const monthlyChange = (journeys, now = new Date()) => {
  const previous = sumEmissions(journeysOfMonth(journeys, now, 1));
  if (previous === 0) return null;
  const current = sumEmissions(journeysOfMonth(journeys, now));
  return ((current - previous) / previous) * 100;
};

export const formatMonth = (date) => date.toLocaleDateString('fr-FR', { month: 'short' });

export const formatMonthName = (date) => date.toLocaleDateString('fr-FR', { month: 'long' });

// « de novembre », mais « d'octobre ».
export const ofMonth = (name) => (/^[aeiouy]/i.test(name) ? `d'${name}` : `de ${name}`);

export const emissionsByMonth = (journeys, now = new Date(), months = 6) =>
  Array.from({ length: months }, (_, index) => {
    const offset = months - 1 - index;
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    return {
      month: formatMonth(date),
      name: formatMonthName(date),
      emissions: sumEmissions(journeysOfMonth(journeys, now, offset)),
      journeys: journeysOfMonth(journeys, now, offset),
    };
  });

// La date d'un trajet dans son mois : 0 le premier jour, 1 le dernier.
export const placeInMonth = (startTime) => {
  const date = new Date(startTime);
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return (date.getDate() - 1) / (days - 1);
};

const dayName = (startTime) => {
  const day = new Date(startTime).getDate();
  return `le ${day === 1 ? '1er' : day}`;
};

// Les trajets d'un mois, en pics pour le graphique : voir scene3d/ridge.js.
export const toPeaks = (journeys) => journeys
  .filter(({ emissionsCo2 }) => emissionsCo2 > 0)
  .map(({ startTime, emissionsCo2 }) => ({ place: placeInMonth(startTime), kilos: emissionsCo2, name: dayName(startTime) }));

export const sortByMostRecent = (journeys) =>
  [...journeys].sort((a, b) => new Date(b.startTime) - new Date(a.startTime));

export const formatNumber = (value, digits = 2) => value.toLocaleString('fr-FR', { maximumFractionDigits: digits });

// Pour un total : au-delà de 100 kg, les décimales n'apprennent rien.
export const formatTotal = (value) => formatNumber(value >= 100 ? Math.round(value) : value);

export const formatDuration = (minutes) => {
  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  return hours > 0 ? `${hours} h ${String(total % 60).padStart(2, '0')}` : `${total} min`;
};

// kg de CO₂ par km : la hauteur de la trace. 0 quand la distance manque.
export const intensityOf = ({ distance, emissionsCo2 }) => (distance > 0 ? emissionsCo2 / distance : 0);
