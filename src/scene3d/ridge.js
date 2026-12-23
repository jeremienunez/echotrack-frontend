// src/scene3d/ridge.js
// Le calcul, sans Three.js : la page s'en sert sans charger la 3D.
// Un mois = une ligne de crête : le mois va de gauche à droite, chaque trajet y fait un pic à sa date.
// Tous les pics d'un graphique ont la même base : la hauteur d'un pic dit ses kilos, et la surface d'une crête, le total du mois.
import { lerp } from './curves';

const SPREAD = 0.1; // demi-largeur d'un pic, en part du mois
const FLOOR = 0.16; // épaisseur d'une crête sans trajet : la ligne reste visible

export const ridgeHeight = (kilos, unit) => FLOOR + kilos * unit;

// Où tombe le sommet d'un pic : il ne dépasse jamais du mois.
export const peakPlace = (place, spread = SPREAD) => lerp(spread, 1 - spread, place);

// trips : [{ place, kilos, spread }], place de 0 (début du mois) à 1 (fin). Renvoie les kilos au point demandé.
export const kilosOn = (trips, at) => trips.reduce((total, { place, kilos, spread = SPREAD }) => {
  const gap = (at - peakPlace(place, spread)) / spread;
  return Math.abs(gap) < 1 ? total + kilos * Math.cos((gap * Math.PI) / 2) ** 2 : total;
}, 0);

export const PLACES = 240; // points calculés par crête
const placeOf = (index) => index / (PLACES - 1);

export const profileOf = (trips) => Float32Array.from({ length: PLACES }, (_, index) => kilosOn(trips, placeOf(index)));

// Le point le plus haut d'une crête : sa place et ses kilos.
export const summitOf = (profile) => profile.reduce(
  (best, kilos, index) => (kilos > best.kilos ? { place: placeOf(index), kilos } : best), { place: 0.5, kilos: 0 }
);

// Le jour qui a le plus de kilos : { place, kilos, name }, ou null. Les trajets d'un même jour s'ajoutent.
export const topDayOf = (trips) => {
  const days = new Map();
  trips.forEach(({ place, kilos, name }) => days.set(place, { place, name, kilos: kilos + (days.get(place)?.kilos ?? 0) }));
  return [...days.values()].reduce((best, day) => (day.kilos > (best?.kilos ?? 0) ? day : best), null);
};

// Pente d'une crête à l'anneau index : elle oriente la lumière sur ses flancs.
export const slopeAt = (heightAt, index, count, step) => {
  const [before, after] = [Math.max(0, index - 1), Math.min(count - 1, index + 1)];
  return (heightAt(after) - heightAt(before)) / ((after - before) * step);
};
