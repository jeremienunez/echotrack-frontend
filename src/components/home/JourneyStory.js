import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fitCanvas, SCENE_FONT, whenFontReady } from '../../scene/canvas';
import { DEMO_MONTHS } from '../../scene/demo';
import { clamp } from '../../scene/iso';
import { drawJourney } from '../../scene/journey';
import SceneStill from '../../scene/SceneStill';
import { anchorAt, stateAt, stepAt } from '../../scene/timeline';
import { TRIP_KM } from '../../scene/world';
import { calculateEmissions, EMISSION_FACTORS, formatNumber } from '../../utils/journeys';
import { useReducedMotion } from '../../utils/useReducedMotion';
import { buttonClass } from '../ui/Button';
import ModeSwitch from './ModeSwitch';

const SWAP_SECONDS = 0.9;

const HERO = {
  title: 'Les trajets de votre flotte laissent une trace',
  text: 'EchoTrack enregistre chaque déplacement, estime son CO₂ et montre comment il évolue.',
};

const ROAD_STEPS = [
  { id: 'note', title: 'Un trajet part de Nice', text: 'Notez-le en une phrase : départ, arrivée, distance. EchoTrack fait le reste.' },
  { id: 'trace', title: 'Il laisse une trace', text: 'Sa longueur, ce sont les kilomètres. Sa hauteur, le CO₂ émis à chaque kilomètre.' },
  { id: 'modes', title: 'Changez de véhicule', text: 'La route est la même, la trace change de hauteur. À vélo, il ne reste qu\'un pointillé.' },
];

const nightSteps = (mode, kg) => [
  {
    id: 'surface',
    title: 'La surface est le CO₂',
    text: `${TRIP_KM} km × ${formatNumber(EMISSION_FACTORS[mode], 3)} = ${formatNumber(kg)} kg. Le même calcul que dans l'application.`,
  },
  { id: 'pli', title: 'La trace se plie', text: 'Elle change de forme, jamais de surface : ce sont toujours les mêmes kilos.' },
  { id: 'mois', title: 'Et rejoint son mois', text: 'Chaque étage est un trajet. En jaune, celui que vous venez de suivre. Données de démonstration.' },
];

const HeroText = () => (
  <>
    <h1 className="titre text-[2.15rem] sm:text-5xl lg:text-[3.6rem]">{HERO.title}</h1>
    <p className="mt-5 max-w-[24em] text-lg leading-snug sm:text-xl">{HERO.text}</p>
    <div className="mt-7 flex flex-wrap gap-3">
      <Link to="/inscription" className={buttonClass('default', 'px-6 py-3 text-base')}>Créer un compte</Link>
      <a href="#calcul" className={buttonClass('secondary', 'px-6 py-3 text-base')}>Essayer le calcul</a>
    </div>
  </>
);

// Version calme : les moments clés du récit en images fixes, sans défilement lié.
const FRAMES = [
  { travel: 0.24, mode: 'DRIVING' },
  { travel: 1, overview: 1, mode: 'DRIVING' },
  { travel: 1, overview: 1, fold: 1, bilan: 1, mode: 'DRIVING' },
];

const stillOf = (state) => (ctx, size, font) => drawJourney(ctx, size, {
  ...state, font, months: DEMO_MONTHS, tripKg: calculateEmissions(TRIP_KM, state.mode),
});

const drawHero = stillOf({ travel: 0.02, mode: 'DRIVING' });
const drawFrames = FRAMES.map(stillOf);

const CalmStory = () => {
  const [surface, , month] = nightSteps('DRIVING', calculateEmissions(TRIP_KM, 'DRIVING'));
  return (
    <>
      <section className="relative min-h-[44rem] overflow-hidden bg-peche-400">
        <SceneStill draw={drawHero} className="absolute inset-0 h-full w-full" />
        <div className="relative mx-auto max-w-7xl px-5 pt-28 sm:px-8 lg:pt-32">
          <div className="max-w-xl"><HeroText /></div>
        </div>
      </section>
      <ol className="grid bg-prune-950 text-peche-200 lg:grid-cols-3">
        {[ROAD_STEPS[1], surface, month].map(({ id, title, text }, index) => (
          <li key={id}>
            <SceneStill draw={drawFrames[index]} className="h-80 w-full" />
            <div className="px-5 py-8 sm:px-8">
              <h2 className="titre text-2xl">{title}</h2>
              <p className="mt-3">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
};

const MovingStory = () => {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const kilometresRef = useRef(null);
  const kilosRef = useRef(null);
  const swapRef = useRef({ mode: 'DRIVING', previousMode: 'DRIVING', at: -Infinity });
  const [mode, setMode] = useState('DRIVING');
  const [step, setStep] = useState(0);

  const changeMode = (next) => {
    if (next === mode) return;
    swapRef.current = { mode: next, previousMode: mode, at: performance.now() / 1000 };
    setMode(next);
  };

  useEffect(() => {
    const [section, canvas] = [sectionRef.current, canvasRef.current];
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const started = performance.now() / 1000;
    let frame = 0;
    let isVisible = true;
    let size = fitCanvas(canvas);
    let shown = null; // avancement affiché, qui rattrape en douceur celui du défilement
    let last = started;

    const paint = () => {
      const now = performance.now() / 1000;
      const { top, height } = section.getBoundingClientRect();
      const target = clamp(-top / Math.max(1, height - window.innerHeight));
      shown = shown === null ? target : shown + (target - shown) * (1 - Math.exp(-(now - last) * 9));
      last = now;

      const swap = swapRef.current;
      const state = stateAt(shown);
      if (size) {
        drawJourney(ctx, size, {
          ...state,
          mode: swap.mode,
          previousMode: swap.previousMode,
          swap: clamp((now - swap.at) / SWAP_SECONDS),
          intro: clamp((now - started) / 1.6),
          time: now - started,
          months: DEMO_MONTHS,
          tripKg: calculateEmissions(TRIP_KM, swap.mode),
          font: SCENE_FONT,
          ...anchorAt(shown, size.width < 760),
        });
      }
      const kilometres = Math.round(state.travel * TRIP_KM);
      if (kilometresRef.current) kilometresRef.current.textContent = `${kilometres} km`;
      if (kilosRef.current) kilosRef.current.textContent = `${formatNumber(calculateEmissions(kilometres, swap.mode))} kg`;
      setStep(stepAt(shown));
    };

    const loop = () => {
      paint();
      frame = isVisible ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!frame && isVisible) frame = requestAnimationFrame(loop);
    };

    // Rien n'est dessiné quand l'animation est hors de l'écran.
    const visibility = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      wake();
    });
    visibility.observe(section);
    const resize = new ResizeObserver(() => { size = fitCanvas(canvas); });
    resize.observe(canvas);
    whenFontReady(wake);
    wake();

    return () => {
      isVisible = false;
      cancelAnimationFrame(frame);
      visibility.disconnect();
      resize.disconnect();
    };
  }, []);

  const isHero = step === 0;
  const isRoad = step >= 1 && step <= 3;
  const night = nightSteps(mode, calculateEmissions(TRIP_KM, mode));
  const isModeStep = step === 3;

  return (
    <section ref={sectionRef} aria-label="Du trajet au bilan" className="relative h-[680vh] bg-prune-950">
      <p className="sr-only">
        Animation au défilement : un trajet de Nice à Lyon laisse une trace, dont la longueur est la distance et la hauteur
        le CO₂ par kilomètre. La trace se plie ensuite et rejoint le bilan du mois.
      </p>
      <div className="sticky top-0 h-screen overflow-hidden bg-peche-400 [height:100svh]">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

        <div className="pointer-events-none relative mx-auto h-full max-w-7xl px-5 sm:px-8">
          <div
            className={`absolute left-5 right-5 top-24 max-w-xl transition duration-500 sm:left-8 lg:top-[17vh] ${
              isHero ? 'pointer-events-auto' : 'invisible -translate-y-6 opacity-0'
            }`}
          >
            <HeroText />
          </div>

          <div
            className={`sur-prune absolute bottom-5 left-5 right-5 rounded-2xl bg-prune-900 p-5 text-peche-200 transition duration-500 sm:bottom-10 sm:left-auto sm:right-8 sm:w-[25rem] sm:p-6 ${
              isRoad ? 'pointer-events-auto' : 'invisible translate-y-6 opacity-0'
            }`}
          >
            <ol className="grid">
              {ROAD_STEPS.map(({ id, title, text }, index) => (
                <li
                  key={id}
                  className={`col-start-1 row-start-1 transition duration-300 ${step === index + 1 ? '' : 'opacity-0'}`}
                >
                  <h2 className="titre text-xl sm:text-2xl">{title}</h2>
                  <p className="mt-2 leading-snug">{text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-white/15 pt-3" aria-hidden="true">
              <span ref={kilometresRef} className="chiffre whitespace-nowrap text-lg">0 km</span>
              <span className="chiffre whitespace-nowrap text-2xl text-trace-300 sm:text-3xl"><span ref={kilosRef}>0 kg</span></span>
            </div>
            <div className={`mt-4 rounded-xl ${isModeStep ? 'ring-2 ring-citron-400' : ''}`}>
              <ModeSwitch mode={mode} onChange={changeMode} />
            </div>
          </div>

          <ol className="absolute left-5 right-5 top-24 grid max-w-md text-peche-200 sm:left-8 lg:top-[20vh]">
            {night.map(({ id, title, text }, index) => (
              <li
                key={id}
                className={`col-start-1 row-start-1 transition duration-500 ${
                  step === index + 4 ? '' : 'translate-y-4 opacity-0'
                }`}
              >
                <h2 className="titre text-3xl sm:text-5xl">{title}</h2>
                <p className="mt-4 text-lg leading-snug">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

const JourneyStory = () => (useReducedMotion() ? <CalmStory /> : <MovingStory />);

export default JourneyStory;
