// src/scene3d/months.js
// Les mois en volume, dans les tableaux de bord : une crête par mois, la plus récente devant. Le mois choisi prend la couleur de la trace.
import {
  Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, NeutralToneMapping, OrthographicCamera, PCFShadowMap, PlaneGeometry, PMREMGenerator,
  Raycaster, Scene, ShadowMaterial, Vector2, Vector3, WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PANTONE } from '../theme/colors';
import { clamp, lerp, smooth, span } from './curves';
import { createRidge } from './relief';
import { peakPlace, PLACES, profileOf, ridgeHeight, summitOf } from './ridge';

const RIDGE = { length: 20, width: 1.5 };
// tall : hauteur du plus haut pic. gap : écart entre deux crêtes. Un cadre étroit les écarte, pour que les noms des mois tiennent.
const WIDE = { tall: 6.4, gap: 2.05 };
const NARROW = { tall: 12, gap: 4.4 };
const VIEW = { turn: 0.24, tilt: 0.5 }; // caméra un peu à droite et au-dessus, en radians
const CLAY = '#f8f6f2';

/**
 * setMonths([{ trips }]) change les mois sans rien recréer : chaque crête glisse vers son nouveau profil.
 * render({ grow, heats, ease }) dessine et renvoie true tant que ça bouge : grow de 0 à 1 fait sortir les crêtes,
 * heats donne pour chacune sa part de couleur, ease la part du chemin à faire vers le bon profil (0 à 1).
 */
export const createMonths = ({ canvas, context, count }) => {
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const environment = new PMREMGenerator(renderer);
  scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.2;
  const sun = new DirectionalLight('#fffaf3', 2.5);
  sun.position.set(-19, 20, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 });
  scene.add(sun, new HemisphereLight('#fff3ee', '#c9b0bb', 0.6));

  const ground = new Mesh(new PlaneGeometry(120, 120), new ShadowMaterial({ color: PANTONE.prune, opacity: 0.24 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  camera.position.set(Math.sin(VIEW.turn) * Math.cos(VIEW.tilt), Math.sin(VIEW.tilt), Math.cos(VIEW.turn) * Math.cos(VIEW.tilt)).multiplyScalar(70);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();

  const [clay, trace] = [new Color(CLAY), new Color(PANTONE.trace)];
  const point = new Vector3();
  const size = { width: 1, height: 1 };
  const ridges = Array.from({ length: count }, () => {
    const material = new MeshStandardMaterial({ color: CLAY, roughness: 0.62 });
    const { object, shape } = createRidge(material, RIDGE);
    scene.add(object);
    return { object, shape, material, goal: null, profile: null };
  });
  let layout = WIDE;
  let unit = 1;

  const measure = () => {
    unit = layout.tall / Math.max(1, ...ridges.map(({ goal }) => (goal ? summitOf(goal).kilos : 0)));
  };

  const setMonths = (months) => {
    months.forEach(({ trips }, index) => {
      const ridge = ridges[index];
      ridge.goal = profileOf(trips);
      ridge.profile ??= ridge.goal.slice();
      ridge.isSettled = false;
    });
    measure();
  };

  // margin : pixels gardés à gauche pour le nom des mois. headroom : en haut, pour la valeur du plus haut pic.
  const resize = (width, height, dpr, { margin = 0, headroom = 0 } = {}) => {
    Object.assign(size, { width, height });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    layout = width / height < 1.6 ? NARROW : WIDE;
    measure();
    const depth = (count - 1) * layout.gap;
    ridges.forEach(({ object }, index) => {
      object.position.z = depth / 2 - (count - 1 - index) * layout.gap;
      object.scale.z = layout.gap / WIDE.gap;
    });
    // Le cadre du graphique dans le plan de la caméra.
    const corners = [-0.5, 0.5].flatMap((side) => [-depth / 2 - 1, depth / 2 + 1].flatMap((z) => [0, z < 0 ? layout.tall : 0].map((y) => (
      point.set(side * (RIDGE.length + 1), y, z).applyMatrix4(camera.matrixWorldInverse).toArray()
    ))));
    const bounds = [0, 1].map((axis) => [Math.min, Math.max].map((pick) => pick(...corners.map((corner) => corner[axis]))));
    const [[left, right], [bottom, top]] = bounds;
    const scale = Math.max((right - left) / (width - margin), (top - bottom) / (height - headroom)); // unités par pixel
    const [spareX, spareY] = [(width - margin) * scale - (right - left), (height - headroom) * scale - (top - bottom)];
    Object.assign(camera, {
      left: left - spareX / 2 - margin * scale, right: right + spareX / 2, bottom: bottom - spareY / 2, top: top + spareY / 2 + headroom * scale,
    });
    camera.updateProjectionMatrix();
  };

  const render = ({ grow = 1, heats, ease = 1 }) => {
    let isMoving = false;
    ridges.forEach((ridge, index) => {
      const { object, shape, material, goal, profile } = ridge;
      if (!ridge.isSettled || ridge.unit !== unit) {
        const step = ease >= 1 ? 1 : ease;
        const before = ridge.unit ?? unit;
        ridge.unit = Math.abs(unit - before) < unit * 0.004 ? unit : lerp(before, unit, step);
        let gap = 0;
        profile.forEach((kilos, at) => {
          profile[at] = lerp(kilos, goal[at], step);
          gap = Math.max(gap, Math.abs(goal[at] - profile[at]));
        });
        ridge.isSettled = gap * unit < 0.01;
        if (ridge.isSettled) profile.set(goal);
        shape(profile, ridge.unit);
        if (!ridge.isSettled || ridge.unit !== unit) isMoving = true;
      }
      const start = ((count - 1 - index) / count) * 0.5;
      object.scale.y = Math.max(0.01, smooth(clamp(span(grow, start, start + 0.5))));
      material.color.copy(clay).lerp(trace, heats[index]);
      material.emissive.copy(trace).multiplyScalar(lerp(0, 0.1, heats[index]));
    });
    renderer.render(scene, camera);
    return isMoving;
  };

  const onScreen = (x, y, z) => {
    point.set(x, y, z).project(camera);
    return { x: ((point.x + 1) / 2) * size.width, y: ((1 - point.y) / 2) * size.height };
  };

  // En pixels : le début de chaque crête, et le dessus d'une crête à une date donnée.
  const starts = () => ridges.map(({ object }) => onScreen(-RIDGE.length / 2 - 0.4, 0.1, object.position.z));
  const above = (index, day) => {
    const { profile, object, unit: tall } = ridges[index];
    const place = peakPlace(day);
    const kilos = profile[Math.round(place * (PLACES - 1))];
    return onScreen((place - 0.5) * RIDGE.length, ridgeHeight(kilos, tall) * object.scale.y, object.position.z);
  };

  // Le mois sous un point de l'image, ou -1.
  const ray = new Raycaster();
  const pick = (x, y) => {
    ray.setFromCamera(new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2), camera);
    const [hit] = ray.intersectObjects(ridges.map(({ object }) => object));
    return hit ? ridges.findIndex(({ object }) => object === hit.object) : -1;
  };

  const dispose = () => {
    ridges.forEach(({ object, material }) => {
      object.geometry.dispose();
      material.dispose();
    });
    environment.dispose();
    renderer.dispose();
  };

  return { setMonths, resize, render, starts, above, pick, dispose, renderer };
};
