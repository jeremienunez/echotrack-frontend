// src/utils/googleMaps.js

// Google Maps ne distingue pas le train des autres transports en commun.
const MAPS_MODES = {
  DRIVING: 'driving',
  TRANSIT: 'transit',
  TRAIN: 'transit',
  WALKING: 'walking',
  BICYCLING: 'bicycling',
  PLANE: 'flying',
};

// Carte intégrée. null sans clé : Google afficherait un message d'erreur à la place de la carte.
export const getEmbedMapUrl = ({ origin, destination, travelMode }) => {
  const key = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
  if (!key || !origin || !destination) return null;
  const params = new URLSearchParams({
    key, origin, destination, mode: MAPS_MODES[travelMode], language: 'fr',
  });
  return `https://www.google.com/maps/embed/v1/directions?${params}`;
};

// Lien public vers Google Maps, sans clé. L'avion n'y est pas un mode reconnu : on laisse Google choisir.
export const getDirectionsLink = ({ origin, destination, travelMode }) => {
  const params = new URLSearchParams({ api: '1', origin, destination });
  if (travelMode !== 'PLANE') params.set('travelmode', MAPS_MODES[travelMode]);
  return `https://www.google.com/maps/dir/?${params}`;
};
