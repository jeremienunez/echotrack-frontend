// src/scene3d/materials.js
// Les matières de la scène : deux Pantone, leurs teintes claires, et le métal, le verre, l'eau qui les reflètent.
import { MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import { PANTONE, PRUNE } from '../theme/colors';

const matte = (color, roughness, more) => new MeshStandardMaterial({ color, roughness, ...more });

// Le rendu assombrit un peu les teintes foncées : la carrosserie part d'une prune plus claire pour finir sur le Pantone 7449 C.
export const createMaterials = () => ({
  land: matte(PANTONE.nuage, 0.95),
  soil: matte('#ddd6cd', 0.95),
  road: matte('#8d7f88', 0.9),
  path: matte('#fbfaf7', 0.9),
  clay: matte('#ffffff', 0.75),
  light: matte('#fbfaf7', 0.5),
  dark: matte(PRUNE[950], 0.55),
  wood: matte('#a8959e', 0.8),
  vehicle: new MeshPhysicalMaterial({ color: '#5c3c54', roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.7 }),
  glass: new MeshPhysicalMaterial({ color: '#b9aeb4', roughness: 0.08, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2 }),
  metal: matte('#d9d2d4', 0.28, { metalness: 0.75, envMapIntensity: 2.2 }),
  water: new MeshPhysicalMaterial({ color: '#b3a4ad', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 1.3 }),
  lamp: matte('#fffaf0', 0.35, { emissive: '#ffe9c9', emissiveIntensity: 0.15 }),
  window: matte('#c8bec1', 0.35, { emissive: '#ffe9c9', emissiveIntensity: 0 }),
  trace: new MeshPhysicalMaterial({ color: PANTONE.trace, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25, emissive: PANTONE.trace, emissiveIntensity: 0.2 }),
  column: matte('#e9e3dc', 0.45),
});
