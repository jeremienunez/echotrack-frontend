import { calculateEmissions } from '../utils/journeys';
import { DEMO_JOURNEYS, DEMO_MONTHS } from './demo';
import { drawFleet } from './fleet';
import { drawJourney } from './journey';
import { drawLandscape } from './landscape';
import { stateAt, stepAt, STEPS } from './timeline';

// Contexte 2D qui vérifie que chaque coordonnée est un vrai nombre : un NaN efface une forme sans rien dire.
const createContext = () => {
  const calls = { count: 0 };
  const methods = [
    'arc', 'beginPath', 'clearRect', 'clip', 'closePath', 'fill', 'fillRect', 'fillText', 'lineTo', 'moveTo',
    'quadraticCurveTo', 'restore', 'save', 'scale', 'setTransform', 'stroke', 'transform', 'translate',
  ];
  const ctx = { globalAlpha: 1, createLinearGradient: () => ({ addColorStop() {} }) };
  methods.forEach((name) => {
    ctx[name] = (...values) => {
      calls.count += 1;
      values.filter((value) => typeof value === 'number').forEach((value) => {
        if (!Number.isFinite(value)) throw new Error(`${name} a reçu ${value}`);
      });
    };
  });
  return { ctx, calls };
};

const SIZES = [{ width: 1280, height: 800 }, { width: 390, height: 780, dpr: 2 }];
const MOMENTS = Array.from({ length: 41 }, (_, index) => index / 40);

test.each(['DRIVING', 'TRAIN', 'PLANE', 'BICYCLING'])('l\'animation se dessine du début à la fin en %s', (mode) => {
  SIZES.forEach((size) => MOMENTS.forEach((progress) => {
    const { ctx, calls } = createContext();
    drawJourney(ctx, size, {
      ...stateAt(progress), mode, previousMode: 'DRIVING', swap: progress, time: progress * 10,
      months: DEMO_MONTHS, tripKg: calculateEmissions(470, mode), font: 'sans-serif',
    });
    expect(calls.count).toBeGreaterThan(40);
  }));
});

test('les illustrations des tableaux de bord acceptent un mois vide ou une distance nulle', () => {
  const { ctx, calls } = createContext();
  drawLandscape(ctx, SIZES[0], { trips: [] });
  drawLandscape(ctx, SIZES[0], { trips: [{ distance: 0, emissionsCo2: 0 }, ...DEMO_JOURNEYS.slice(0, 6)] });
  drawFleet(ctx, SIZES[1], { months: [{ month: 'déc.', emissions: 0 }], font: 'sans-serif' });
  expect(calls.count).toBeGreaterThan(200);
});

test('le récit passe par toutes ses étapes, dans l\'ordre', () => {
  expect(MOMENTS.map(stepAt).filter((step, index, all) => step !== all[index - 1])).toEqual(STEPS.map((_, index) => index));
  expect(stateAt(0)).toEqual({ travel: 0, overview: 0, fold: 0, bilan: 0 });
  expect(stateAt(1)).toEqual({ travel: 1, overview: 1, fold: 1, bilan: 1 });
});

test('les trajets de démonstration suivent le calcul de l\'application', () => {
  const lyon = DEMO_JOURNEYS.at(-1);
  expect(lyon).toMatchObject({ startLocation: 'Nice', endLocation: 'Lyon', distance: 470, emissionsCo2: 86.95 });
  expect(DEMO_MONTHS).toHaveLength(6);
});
