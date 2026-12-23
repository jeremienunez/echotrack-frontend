// src/scene/canvas.js
// Réglage d'un canvas à la taille de sa boîte, avec une netteté plafonnée pour rester fluide.
export const SCENE_FONT = '"Anybody Variable", "Figtree Variable", sans-serif';

const MAX_PIXELS = 5_000_000;

export const fitCanvas = (canvas) => {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (width * height)));
  const [pixelWidth, pixelHeight] = [Math.round(width * dpr), Math.round(height * dpr)];
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  return { width, height, dpr };
};

// Les panneaux du décor sont écrits avec la police du site : on redessine quand elle est arrivée.
export const whenFontReady = (callback) => {
  document.fonts?.load?.(`800 expanded 20px ${SCENE_FONT}`).then(callback, callback);
};
