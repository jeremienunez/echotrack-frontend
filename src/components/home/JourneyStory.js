import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown } from 'lucide-react';
import stillImage from '../../assets/scene/route.jpg';
import stillImageMobile from '../../assets/scene/route-mobile.jpg';
import { DEMO_MONTHS } from '../../data/demo';
import { clamp, smooth, span, STOPS, TRIP_KM } from '../../scene3d/curves';
import { calculateEmissions, formatNumber } from '../../utils/journeys';
import { useReducedMotion } from '../../utils/useReducedMotion';
import { canUse3d } from '../../utils/webgl';
import ModePicker from '../ModePicker';
import { buttonClass } from '../ui/Button';
import { isNight, stateAt, stepAt, STEPS, travelledAt } from './story';

const INTRO_SECONDS = 2.4;
const SWAP_SECONDS = 0.9;
const NARROW = 820;

const LINES = {
  trace: 'Plus elle est haute, plus vous polluez.',
  modes: 'Changez de véhicule, elle change.',
  carte: 'Nice – Lyon, en une seule trace.',
  enroule: 'À l\'arrivée, elle s\'enroule.',
  mois: 'Et votre mois se lit d\'un coup d\'œil.',
};

// Relie le défilement à la scène Three.js. La scène est chargée à part : le texte n'attend pas la 3D.
const useStory = ({ filmRef, stageRef, canvasRef, labelRefs, kilometresRef, kilosRef, swapRef, isCalm, onStep }) => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const [film, stageBox, canvas] = [filmRef.current, stageRef.current, canvasRef.current];
    const has3d = canUse3d();
    let isGone = false;
    let isSeen = true;
    let scene = null;
    let frame = 0;
    let last = 0;
    let shown = null; // avancement affiché, qui rattrape en douceur celui du défilement
    let intro = isCalm ? 1 : 0;
    let size = { width: 1, height: 1 };

    const readScroll = () => {
      const { top, height } = film.getBoundingClientRect();
      return clamp(-top / Math.max(1, height - window.innerHeight));
    };

    const paint = (now) => {
      frame = 0;
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;
      const goal = readScroll();
      const step = stepAt(goal);
      if (isCalm) shown = STEPS[step].still;
      else shown = shown === null ? goal : shown + (goal - shown) * Math.min(1, delta * 7);
      const swap = swapRef.current;
      intro = Math.min(1, intro + delta / INTRO_SECONDS);
      swap.progress = isCalm ? 1 : Math.min(1, swap.progress + delta / SWAP_SECONDS);

      const state = stateAt(shown, intro);
      onStep(step, isNight(state));
      const kilometres = Math.round(TRIP_KM * travelledAt(shown));
      kilometresRef.current.textContent = `${formatNumber(kilometres)} km`;
      kilosRef.current.textContent = formatNumber(calculateEmissions(kilometres, swap.mode));

      if (!scene) return;
      const isNarrow = size.width < NARROW;
      scene.render({
        ...state,
        mode: swap.mode,
        previousMode: swap.previousMode,
        swap: swap.progress,
        // Sur la carte, tout remonte pour laisser la place au choix du véhicule.
        shiftX: isNarrow ? 0 : 0.15 - 0.03 * smooth(span(shown, 0.03, 0.12)),
        // Sur téléphone, la carte descend sous le chiffre.
        shiftY: isNarrow ? 0.05 + 0.035 * state.overview * (1 - state.coil) : 0.09 - 0.12 * state.overview * (1 - state.coil) - 0.05 * state.coil,
        time: isCalm ? 0 : now / 1000,
      });
      const showsTowns = shown > 0.04 && shown < 0.64 && (swap.mode !== 'PLANE' || shown > 0.52);
      scene.labels().forEach(({ name, x, y, isMonth, isVisible }, index) => {
        const label = labelRefs.current[index];
        // Un nom de ville ne passe jamais sur le titre ni sur les chiffres.
        const isOnText = state.overview < 0.5 && (isNarrow ? y < size.height * 0.37 : y < size.height * 0.48 && x < size.width * 0.45);
        label.textContent = name;
        label.style.opacity = isVisible && (isMonth || (showsTowns && !isOnText)) ? 1 : 0;
        label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      });
      if (!isCalm && isSeen) wake();
    };
    const wake = () => {
      if (!frame && !isGone) frame = requestAnimationFrame(paint);
    };

    const fit = () => {
      const { width, height } = stageBox.getBoundingClientRect();
      if (!width || !height) return;
      size = { width, height };
      scene?.resize(width, height, Math.min(window.devicePixelRatio, width < NARROW ? 1.75 : 2));
      wake();
    };
    const resize = new ResizeObserver(fit);
    resize.observe(stageBox);
    // Rien n'est dessiné quand le récit est hors de l'écran.
    const visibility = new IntersectionObserver(([entry]) => {
      isSeen = entry.isIntersecting;
      wake();
    });
    visibility.observe(stageBox);
    window.addEventListener('scroll', wake, { passive: true });
    swapRef.current.wake = wake;

    if (has3d) {
      import('../../scene3d/stage').then(({ createStage }) => {
        if (isGone) return;
        scene = createStage({ canvas, months: DEMO_MONTHS, isLight: window.innerWidth < NARROW });
        fit();
        setIsReady(true);
      }).catch(() => {}); // l'image fixe reste en place
    }
    wake();

    return () => {
      isGone = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', wake);
      resize.disconnect();
      visibility.disconnect();
      scene?.dispose();
    };
  }, [filmRef, stageRef, canvasRef, labelRefs, kilometresRef, kilosRef, swapRef, isCalm, onStep]);

  return isReady;
};

const JourneyStory = () => {
  const isCalm = useReducedMotion();
  const filmRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const labelRefs = useRef([]);
  const kilometresRef = useRef(null);
  const kilosRef = useRef(null);
  const swapRef = useRef({ mode: 'DRIVING', previousMode: 'DRIVING', progress: 1 });
  const [mode, setMode] = useState('DRIVING');
  const [place, setPlace] = useState({ step: 0, night: false });

  const [onStep] = useState(() => (step, night) => setPlace((previous) => (
    previous.step === step && previous.night === night ? previous : { step, night }
  )));
  const isReady = useStory({ filmRef, stageRef, canvasRef, labelRefs, kilometresRef, kilosRef, swapRef, isCalm, onStep });

  const changeMode = (next) => {
    Object.assign(swapRef.current, { mode: next, previousMode: mode, progress: 0 });
    swapRef.current.wake?.();
    setMode(next);
  };

  const { id } = STEPS[place.step];
  const isHero = place.step === 0;
  const isRoad = ['trace', 'modes', 'carte'].includes(id);

  return (
    <section ref={filmRef} aria-label="Du trajet au bilan" className="relative h-[600vh] bg-prune-950">
      <div
        ref={stageRef}
        className={`sticky top-0 h-screen overflow-hidden bg-argile transition-colors duration-500 [height:100svh] ${place.night ? 'sur-prune text-white' : ''}`}
      >
        <picture>
          <source media={`(max-width: ${NARROW - 1}px)`} srcSet={stillImageMobile} />
          <img src={stillImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
        </picture>
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${isReady ? '' : 'opacity-0'}`}
          aria-hidden="true"
        />
        <div aria-hidden="true">
          {[...STOPS, ...DEMO_MONTHS].map((_, index) => (
            <span
              key={index}
              ref={(element) => { labelRefs.current[index] = element; }}
              className={`pointer-events-none absolute left-0 top-0 whitespace-nowrap font-display text-sm font-semibold opacity-0 transition-opacity duration-300 ${
                index < STOPS.length ? 'rounded-full bg-white px-3 py-1 text-prune-900' : 'text-white'
              }`}
            />
          ))}
        </div>

        <div className="pointer-events-none absolute inset-0 mx-auto max-w-7xl px-5 sm:px-10">
          <div className={`absolute left-5 right-5 top-28 transition duration-500 sm:left-10 sm:top-[20vh] sm:max-w-xl ${
            isHero ? 'pointer-events-auto' : 'invisible -translate-y-4 opacity-0'
          }`}
          >
            <h1 className="titre text-[2.75rem] sm:text-7xl">Chaque trajet laisse une trace.</h1>
            <Link to="/inscription" className={buttonClass('default', 'mt-8 px-8')}>Commencer</Link>
          </div>

          <div className="absolute left-5 right-5 top-28 sm:left-10 sm:top-[20vh] sm:max-w-lg">
            <ul className="grid">
              {STEPS.slice(1).map((step, index) => (
                <li
                  key={step.id}
                  className={`col-start-1 row-start-1 transition duration-500 ${place.step === index + 1 ? '' : 'translate-y-4 opacity-0'}`}
                >
                  <h2 className="titre text-[2rem] sm:text-5xl">{LINES[step.id]}</h2>
                </li>
              ))}
            </ul>
            <p className={`mt-6 transition duration-500 ${isRoad ? '' : 'translate-y-4 opacity-0'}`} aria-hidden="true">
              <span className="chiffre block whitespace-nowrap text-5xl sm:text-7xl"><span ref={kilosRef}>0</span> kg</span>
              <span ref={kilometresRef} className="mt-1 block text-lg">0 km</span>
            </p>
          </div>

          <ArrowDown
            className={`absolute bottom-8 left-1/2 h-6 w-6 -translate-x-1/2 transition-opacity motion-safe:animate-bounce ${isHero ? '' : 'opacity-0'}`}
            aria-hidden="true"
          />

          <ModePicker
            name="scene-mode"
            legend="Véhicule de l'animation"
            value={mode}
            onChange={changeMode}
            className={`absolute inset-x-5 bottom-6 transition duration-500 sm:inset-x-auto sm:bottom-10 sm:right-10 sm:w-[30rem] ${
              isRoad ? 'pointer-events-auto' : 'invisible translate-y-4 opacity-0'
            }`}
          />
          <p className={`absolute bottom-6 left-5 text-sm transition-opacity sm:left-10 ${id === 'mois' ? '' : 'opacity-0'}`}>Trajets d'exemple</p>
        </div>
      </div>
    </section>
  );
};

export default JourneyStory;
