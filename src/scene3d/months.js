// src/scene3d/months.js
// Les mois en volume : une colonne par mois, un étage par trajet. Le mois choisi prend la couleur de la trace.
// Vue de face, sans perspective : chaque colonne reste au-dessus de son nom, écrit en HTML.
import {
  Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, NeutralToneMapping, OrthographicCamera, PCFShadowMap,
  PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, Vector3, WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PANTONE } from '../theme/colors';
import { clamp, lerp, smooth, span } from './curves';
import { cylinder, mesh } from './shapes';

const GAP = 3;
const RADIUS = 1.18;
const TILT = 0.3; // hauteur de la caméra, en radians
const FLOOR = 0.2; // part de l'image gardée sous les colonnes
const SEAM = 0.05;
const HEADROOM = 34; // en pixels
const CLAY = '#f8f6f2';
const TRACE = PANTONE.trace;

/**
 * setMonths([{ layers }]) change les mois sans rien recréer : chaque colonne glisse vers sa nouvelle hauteur.
 * render({ grow, heats, ease }) dessine et renvoie true tant que ça bouge : grow de 0 à 1 fait sortir les colonnes,
 * heats donne pour chacune sa part de couleur, ease la part du chemin à faire vers la bonne hauteur (0 à 1).
 */
export const createMonths = ({ canvas, context, count }) => {
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const environment = new PMREMGenerator(renderer);
  scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;
  const sun = new DirectionalLight('#ffffff', 2);
  const width = count * GAP;
  sun.position.set(-1.5, 24, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  sun.shadow.radius = 6;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -width, right: width, top: width, bottom: -width, near: 1, far: 80 });
  scene.add(sun, new HemisphereLight('#ffffff', '#ded3d9', 1.1));

  const ground = new Mesh(new PlaneGeometry(width * 3, width * 3), new ShadowMaterial({ color: PANTONE.prune, opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const [clay, trace] = [new Color(CLAY), new Color(TRACE)];
  const top = new Vector3();
  const size = { width: 1, height: 1 };
  let months = [];
  let columns = [];
  let room = 0; // hauteur donnée à la plus haute colonne

  const clear = () => columns.forEach(({ group, material }) => {
    scene.remove(group);
    group.children.forEach(({ geometry }) => geometry.dispose());
    material.dispose();
  });

  const build = () => {
    if (!room || !months.length) return;
    const unit = room / Math.max(1, ...months.map(({ layers }) => layers.reduce((sum, kg) => sum + kg, 0))); // hauteur de 1 kg
    const before = columns.map(({ height }) => height);
    clear();
    columns = months.map(({ layers }, index) => {
      const group = new Group();
      const material = new MeshStandardMaterial({ color: CLAY, roughness: 0.7 });
      group.position.x = (index - (count - 1) / 2) * GAP;
      let goal = 0;
      layers.forEach((kg) => {
        const tall = Math.max(0.08, kg * unit - SEAM);
        group.add(mesh(cylinder(RADIUS, tall, Math.min(0.12, tall / 3)), material, [0, goal, 0], { receive: true }));
        goal += tall + SEAM;
      });
      // Un mois sans CO₂ garde un socle, pour rester visible.
      if (layers.length === 0) {
        group.add(mesh(cylinder(RADIUS, 0.08, 0.03), material, [0, 0, 0], { receive: true }));
        goal = 0.08;
      }
      scene.add(group);
      return { group, material, goal, height: before[index] ?? goal };
    });
  };

  const setMonths = (next) => {
    months = next;
    build();
  };

  const resize = (pixelWidth, pixelHeight, dpr) => {
    Object.assign(size, { width: pixelWidth, height: pixelHeight });
    renderer.setPixelRatio(dpr);
    renderer.setSize(pixelWidth, pixelHeight, false);
    const tall = (width * pixelHeight) / pixelWidth;
    Object.assign(camera, { left: -width / 2, right: width / 2, top: tall * (1 - FLOOR), bottom: -tall * FLOOR });
    camera.position.set(0, Math.sin(TILT) * 60, Math.cos(TILT) * 60);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Place gardée en haut pour les valeurs, écrites en HTML.
    const next = ((tall * (1 - FLOOR)) - RADIUS * Math.sin(TILT) - (HEADROOM * width) / pixelWidth) / Math.cos(TILT);
    if (Math.abs(next - room) < 1e-3) return;
    columns.forEach((column) => { column.height *= next / room; });
    room = next;
    build();
  };

  const render = ({ grow = 1, heats, ease = 1 }) => {
    let isMoving = false;
    columns.forEach((column, index) => {
      const { group, material, goal } = column;
      const start = (index / count) * 0.5;
      const isNear = Math.abs(goal - column.height) < 0.01;
      column.height = isNear ? goal : lerp(column.height, goal, ease);
      if (!isNear) isMoving = true;
      column.shown = column.height * smooth(clamp(span(grow, start, start + 0.5)));
      group.scale.y = Math.max(0.001, column.shown / goal);
      material.color.copy(clay).lerp(trace, heats[index]);
      material.emissive.copy(trace).multiplyScalar(lerp(0, 0.1, heats[index]));
    });
    renderer.render(scene, camera);
    return isMoving;
  };

  // Haut de chaque colonne, en pixels depuis le haut de l'image.
  const tops = () => columns.map(({ group, shown }) => {
    top.set(group.position.x, shown, -RADIUS).project(camera);
    return ((1 - top.y) / 2) * size.height;
  });

  const dispose = () => {
    clear();
    environment.dispose();
    renderer.dispose();
  };

  return { setMonths, resize, render, tops, dispose, renderer };
};
