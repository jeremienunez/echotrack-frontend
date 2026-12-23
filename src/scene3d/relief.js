// src/scene3d/relief.js
import { createRibbon, createSections, fillRibbon } from './curves';
import { PLACES, ridgeHeight, slopeAt } from './ridge';
import { mesh, toGeometry } from './shapes';

// Une crête en volume, posée à plat, centrée. shape(profile, unit) : unit est la hauteur de 1 kg.
export const createRidge = (material, { length, width }) => {
  const sectionOf = createSections(width, width * 0.42, 6);
  const ribbon = createRibbon(PLACES, sectionOf(1).points.length);
  const geometry = toGeometry(ribbon);
  const object = mesh(geometry, material, [0, 0, 0], { receive: true });
  const step = length / (PLACES - 1);

  const shape = (profile, unit) => {
    const heightAt = (index) => ridgeHeight(profile[index], unit);
    fillRibbon(ribbon, (index) => sectionOf(heightAt(index)), (index) => ({
      x: index * step - length / 2, y: 0, z: 0, dx: 1, dz: 0, slope: slopeAt(heightAt, index, PLACES, step),
    }));
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
    geometry.computeBoundingSphere();
  };
  return { object, shape };
};
