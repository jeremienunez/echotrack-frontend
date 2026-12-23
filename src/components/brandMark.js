// src/components/brandMark.js
// Le « e » d'EchoTrack, dessiné d'un seul trait : une route qui fait une boucle et repart. Grille de 104 × 100.
export const MARK_WIDTH = 16;

// Point de départ, puis des triplets de points de courbes de Bézier.
export const MARK_POINTS = [
  [10, 60], [40, 60], [82, 56], [82, 33], [82, 15], [68, 9], [54, 9], [32, 9], [18, 27], [18, 51], [18, 76], [34, 91], [57, 91], [73, 91], [85, 86],
  [95, 78],
];

const [start, ...points] = MARK_POINTS.map((point) => point.join(' '));
export const MARK_PATH = `M${start}C${points.join(' ')}`;
