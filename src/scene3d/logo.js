// src/scene3d/logo.js
// Le logo en volume : la même boucle que src/components/brandMark.js, en tube lisse qui passe par-dessus lui-même.
import {
  CatmullRomCurve3, CubicBezierCurve3, CurvePath, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, NeutralToneMapping,
  PerspectiveCamera, PMREMGenerator, Scene, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MARK_POINTS, MARK_WIDTH } from '../components/brandMark';
import { lerp, smooth, span } from './curves';

const SEGMENTS = 260;
const SIDES = 40;
const RADIUS = MARK_WIDTH / 2;

// Au croisement, le départ passe devant et la grande boucle derrière : un pont, pas une soudure.
const depthAt = (u) => lerp(RADIUS * 1.05, 0, smooth(span(u, 0.05, 0.36))) - RADIUS * 1.05 * smooth(span(u, 0.36, 0.56)) * (1 - smooth(span(u, 0.66, 0.95)));

const createCurve = () => {
  const flat = new CurvePath();
  const [start, ...points] = MARK_POINTS.map(([x, y]) => new Vector3(x - 52, 50 - y, 0));
  let from = start;
  for (let index = 0; index < points.length; index += 3) {
    flat.add(new CubicBezierCurve3(from, points[index], points[index + 1], points[index + 2]));
    from = points[index + 2];
  }
  const count = 90;
  return new CatmullRomCurve3(Array.from({ length: count + 1 }, (_, index) => {
    const point = flat.getPointAt(index / count);
    point.z = depthAt(index / count);
    return point;
  }));
};

/** render({ draw, turn, tilt }) : draw de 0 à 1 trace le « e », turn et tilt le font pivoter, en radians. */
export const createLogo = ({ canvas, context, color }) => {
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const environment = new PMREMGenerator(renderer);
  scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  const sun = new DirectionalLight('#ffffff', 2.2);
  sun.position.set(-60, 90, 120);
  scene.add(sun, new HemisphereLight('#ffffff', '#ffd9d0', 1));

  const curve = createCurve();
  const material = new MeshStandardMaterial({ color, roughness: 0.28 });
  const tube = new Mesh(new TubeGeometry(curve, SEGMENTS, RADIUS, SIDES), material);
  const cap = new SphereGeometry(RADIUS, SIDES, 24);
  const [first, last] = [new Mesh(cap, material), new Mesh(cap, material)];
  first.position.copy(curve.getPointAt(0));
  const mark = new Group();
  mark.add(tube, first, last);
  scene.add(mark);
  const camera = new PerspectiveCamera(24, 1, 10, 1000);

  const resize = (width, height, dpr) => {
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.set(0, 0, 330 / Math.min(1, camera.aspect));
    camera.updateProjectionMatrix();
  };

  const render = ({ draw = 1, turn = 0, tilt = 0 }) => {
    const rings = Math.max(1, Math.round(draw * SEGMENTS));
    tube.geometry.setDrawRange(0, rings * SIDES * 6);
    last.position.copy(curve.getPointAt(rings / SEGMENTS));
    mark.rotation.set(tilt, turn, 0);
    renderer.render(scene, camera);
  };

  const dispose = () => {
    [tube.geometry, cap, material, environment, renderer].forEach((item) => item.dispose());
  };

  return { resize, render, dispose, renderer };
};
