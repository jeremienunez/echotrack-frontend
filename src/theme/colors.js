// src/theme/colors.js
// Toutes les couleurs du site, lues par Tailwind, par les scènes 3D et par les styles.
// Deux Pantone et deux neutres Pantone ; le reste en est un mélange avec du blanc ou du noir.
export const PANTONE = {
  prune: '#41273b', // Pantone 7449 C : texte, boutons, véhicules
  trace: '#f9423a', // Pantone Warm Red C : le CO₂ et le logo, rien d'autre
  nuage: '#f0eee9', // Pantone 11-4201 TCX Cloud Dancer : fonds clairs, terre de la scène
  argile: '#d7d2cb', // Pantone Warm Gray 1 C : fond de la scène, bords
};

// Texte lisible sur blanc à partir de 500.
export const PRUNE = {
  50: '#f8f7f4',
  100: PANTONE.nuage,
  200: '#e4e0da',
  300: PANTONE.argile,
  400: '#97868f',
  500: '#6e5a69',
  700: '#5b3b53',
  800: '#4c3046', // le ciel de nuit, à l'horizon
  900: PANTONE.prune,
  950: '#24131f',
};

// En petit texte sur fond clair, prendre 700.
export const TRACE = { 500: PANTONE.trace, 700: '#b3261f' };
