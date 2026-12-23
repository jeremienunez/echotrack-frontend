// src/scene/lights.js
// La lumière change avec la route : aube à Nice, midi en Provence, soir dans la vallée du Rhône, nuit à Lyon.
import { clamp, mix } from './iso';

const LIGHTS = [
  {
    at: 0,
    skyTop: '#ffb99b', skyLow: '#ffe6cf', sun: '#fff3d6',
    ground: '#eab98d', grass: '#a3a765', sea: '#4c9a8c', foam: '#dff0df', road: '#4d2f47', line: '#ffe9d6',
    foliage: '#2f6d50', trunk: '#8a5140', rock: '#c97f68', wall: '#fff3e4', roof: '#cd8263', crop: '#8f7fae',
    glass: '#7a4b5f', soil: '#8d4a45', shade: '#6b2a4a', cloud: '#fff4ea',
  },
  {
    at: 0.36,
    skyTop: '#fbd45f', skyLow: '#fff1c2', sun: '#fffbe6',
    ground: '#ecc777', grass: '#93a653', sea: '#3f9080', foam: '#e9f3d9', road: '#533549', line: '#fff3d0',
    foliage: '#2f6f48', trunk: '#8c5a3c', rock: '#d9a07a', wall: '#fff6e0', roof: '#cf8a5b', crop: '#8d78b4',
    glass: '#7b5560', soil: '#9a5b43', shade: '#743a4a', cloud: '#fffaf0',
  },
  {
    at: 0.7,
    skyTop: '#d95a63', skyLow: '#ffb98c', sun: '#ffe3a8',
    ground: '#c98673', grass: '#80704f', sea: '#8a5b77', foam: '#ffd2ac', road: '#3d2139', line: '#ffcfa8',
    foliage: '#3c4c47', trunk: '#5e3440', rock: '#a45c60', wall: '#fbd2b0', roof: '#a35a5c', crop: '#7a4f7c',
    glass: '#f8c95f', soil: '#6d3345', shade: '#3a1235', cloud: '#ffd9bd',
  },
  {
    at: 0.86,
    skyTop: '#5c1f4b', skyLow: '#f0785a', sun: '#ffd99c',
    ground: '#8f5a68', grass: '#5f4f51', sea: '#6b4470', foam: '#e79a90', road: '#301a30', line: '#e6b6ab',
    foliage: '#333845', trunk: '#442338', rock: '#75435a', wall: '#c4899a', roof: '#743f55', crop: '#643f70',
    glass: '#f8d052', soil: '#4b233c', shade: '#240b26', cloud: '#a8506a',
  },
  {
    at: 1,
    skyTop: '#1b0e1a', skyLow: '#5b2a4c', sun: '#ffeec4',
    ground: '#5b3a5c', grass: '#463650', sea: '#3a2350', foam: '#8f6a92', road: '#231325', line: '#c9a5bd',
    foliage: '#2b2440', trunk: '#2e1a30', rock: '#4c2e4f', wall: '#77527a', roof: '#442745', crop: '#513c66',
    glass: '#f7dc4a', soil: '#321a34', shade: '#120714', cloud: '#5a3459',
  },
];

export const TRACE = '#ff4a2b';
export const CITRON = '#f7dc4a';
export const PRUNE = '#2a1628';

// Position de 0 (Nice) à 1 (Lyon). Le résultat est gardé : la route n'a que 120 teintes différentes.
const cache = new Map();
export const lightAt = (position) => {
  const step = Math.round(clamp(position) * 120);
  if (!cache.has(step)) {
    const value = step / 120;
    const next = LIGHTS.findIndex(({ at }) => at >= value);
    const to = LIGHTS[next];
    const from = LIGHTS[Math.max(0, next - 1)];
    const t = to === from ? 0 : (value - from.at) / (to.at - from.at);
    cache.set(step, Object.fromEntries(
      Object.keys(to).filter((key) => key !== 'at').map((key) => [key, mix(from[key], to[key], t)])
    ));
  }
  return cache.get(step);
};
