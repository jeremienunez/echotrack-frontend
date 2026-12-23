// Vrai si l'appareil sait dessiner en 3D. Sinon, chaque scène garde sa version simple.
export const canUse3d = () => {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
};
