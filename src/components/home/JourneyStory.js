import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown } from 'lucide-react';
import stillImage from '../../assets/scene/route.jpg';
import stillImageMobile from '../../assets/scene/route-mobile.jpg';
import { DEMO_MONTHS, DEMO_TRIP_PLACE } from '../../data/demo';
import { clamp, smooth, span, STOPS } from '../../scene3d/curves';
import { kilometresAt, kilosAt, LEGS, TRIP_KILOS } from '../../scene3d/route';
import { calculateEmissions, EMISSION_FACTORS, formatNumber } from '../../utils/journeys';
import { useReducedMotion } from '../../utils/useReducedMotion';
import { canUse3d } from '../../utils/webgl';
import MonthRidges from '../MonthRidges';
import TripSentence from '../TripSentence';
import { buttonClass } from '../ui/Button';
import { isNight, roadPlace, stateAt, stepAt, STEPS } from './story';

const INTRO_SECONDS = 2.4;
const NARROW = 820;
const DEMO_TRIP = { origin: 'Nice', destination: 'Lyon', distance: '470', travelMode: 'DRIVING' };

const LINES = {
  DRIVING: 'En voiture, la trace est haute.',
  TRANSIT: 'En bus, elle baisse de moitié.',
  TRAIN: 'En train, elle reste basse.',
  PLANE: 'En avion, elle s\'envole.',
  BICYCLING: 'À vélo, elle disparaît.',
  WALKING: 'À pied, toujours rien.',
  carte: 'Toute la trace, d\'un seul regard.',
  pic: 'À l\'arrivée, un trajet fait un pic.',
  mois: 'Mois après mois, votre relief.',
  essai: 'À vous d\'essayer.',
};

// Une ville, une étape vue d'en haut, un mois ou le pic du trajet : le style de chaque annotation.
const LABEL_STYLES = {
  town: 'rounded-full bg-white px-3 py-1 text-sm text-prune-900',
  leg: 'text-center text-sm leading-tight text-white sm:text-base [&_b]:block',
  month: 'text-sm text-white',
  peak: 'etiquette',
};
const LABELS = [...STOPS.map(() => 'town'), ...LEGS.map(() => 'leg'), ...DEMO_MONTHS.map(() => 'month'), 'peak'];
// Où l'annotation se pose par rapport à son point.
const LABEL_ANCHORS = { town: '-50%, -50%', leg: '-50%, -50%', month: '-100%, -50%', peak: '-50%, -100%' };

// Relie le défilement à la scène Three.js. La scène est chargée à part : le texte n'attend pas la 3D.
const useStory = ({ filmRef, stageRef, canvasRef, labelRefs, kilometresRef, kilosRef, tripRef, isCalm, onStep }) => {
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
    let tripKilos = TRIP_KILOS; // le pic du trajet, qui glisse vers celui écrit dans l'essai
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
      intro = Math.min(1, intro + delta / INTRO_SECONDS);

      const state = stateAt(shown, intro);
      onStep(step, isNight(state));
      const place = roadPlace(state);
      kilometresRef.current.textContent = `${formatNumber(Math.round(kilometresAt(place)))} km`;
      kilosRef.current.textContent = formatNumber(kilosAt(place), 1);

      const goalKilos = STEPS[step].id === 'essai' ? tripRef.current.kilos : TRIP_KILOS;
      tripKilos = isCalm ? goalKilos : tripKilos + (goalKilos - tripKilos) * Math.min(1, delta * 5);

      if (!scene) return;
      const isNarrow = size.width < NARROW;
      scene.render({
        ...state,
        trip: { kilos: tripKilos, name: tripRef.current.name },
        shiftX: isNarrow ? 0 : 0.15 - 0.03 * smooth(span(shown, 0.03, 0.12)) + 0.08 * smooth(state.bilan),
        // Sur téléphone, la carte descend sous le chiffre.
        shiftY: isNarrow ? 0.05 + 0.035 * state.overview * (1 - state.unfold) : 0.09 - 0.07 * state.overview,
        time: isCalm ? 0 : now / 1000,
      });
      const isRiding = state.overview < 0.5;
      scene.labels().forEach(({ name, kilos, x, y, kind, isVisible }, index) => {
        const label = labelRefs.current[index];
        // Un nom de ville ne passe jamais sur le titre ni sur les chiffres.
        const isOnText = isNarrow ? y < size.height * 0.37 : y < size.height * 0.48 && x < size.width * 0.45;
        const isWanted = kind === 'town' ? isRiding && shown > 0.03 && !isOnText : true;
        label.querySelector('[data-name]').textContent = name || 'Trajet';
        if (kind !== 'town') label.querySelector('[data-kilos]').textContent = `${formatNumber(kilos, 0)}${isNarrow && kind === 'month' ? '' : ' kg'}`;
        label.style.opacity = isVisible && isWanted ? 1 : 0;
        label.style.transform = `translate(${x}px, ${y}px) translate(${LABEL_ANCHORS[kind]})`;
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
    const trip = tripRef.current;
    trip.wake = wake;

    if (has3d) {
      import('../../scene3d/stage').then(({ createStage }) => {
        if (isGone) return;
        scene = createStage({ canvas, months: DEMO_MONTHS, tripPlace: DEMO_TRIP_PLACE, isLight: window.innerWidth < NARROW });
        fit();
        setIsReady(true);
      }).catch(() => {}); // l'image fixe reste en place
    }
    wake();

    return () => {
      isGone = true;
      trip.wake = null;
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', wake);
      resize.disconnect();
      visibility.disconnect();
      scene?.dispose();
    };
  }, [filmRef, stageRef, canvasRef, labelRefs, kilometresRef, kilosRef, tripRef, isCalm, onStep]);

  return isReady;
};

// Sans 3D, le même graphique à plat.
const FlatMonths = ({ kilos, name }) => {
  const [selected, setSelected] = useState(DEMO_MONTHS.length - 1);
  const months = DEMO_MONTHS.map(({ month, trips }, index) => {
    const all = index === DEMO_MONTHS.length - 1 ? [...trips, { place: DEMO_TRIP_PLACE, kilos, name }] : trips;
    return { month, trips: all, emissions: all.reduce((sum, trip) => sum + trip.kilos, 0) };
  });
  return (
    <div className="pointer-events-auto absolute inset-x-5 top-44 rounded-[2rem] bg-prune-100 p-4 text-prune-900 sm:bottom-24 sm:left-auto sm:right-10 sm:top-[20vh] sm:w-[34rem]">
      <MonthRidges months={months} selected={selected} onSelect={setSelected} className="h-52 sm:h-full" />
    </div>
  );
};

const JourneyStory = () => {
  const isCalm = useReducedMotion();
  const filmRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const labelRefs = useRef([]);
  const kilometresRef = useRef(null);
  const kilosRef = useRef(null);
  const [place, setPlace] = useState({ step: 0, night: false });

  const [onStep] = useState(() => (step, night) => setPlace((previous) => (
    previous.step === step && previous.night === night ? previous : { step, night }
  )));
  const [trip, setTrip] = useState(DEMO_TRIP);
  const kilos = calculateEmissions(Math.max(0, Number(trip.distance) || 0), trip.travelMode);
  const tripRef = useRef({ kilos, name: trip.destination, wake: null });
  const isReady = useStory({ filmRef, stageRef, canvasRef, labelRefs, kilometresRef, kilosRef, tripRef, isCalm, onStep });
  const [has3d] = useState(canUse3d);

  useEffect(() => {
    Object.assign(tripRef.current, { kilos, name: trip.destination });
    tripRef.current.wake?.();
  }, [kilos, trip.destination]);

  const { id } = STEPS[place.step];
  const isHero = place.step === 0;
  const isTrying = id === 'essai';
  const isRoad = !['depart', 'pic', 'mois', 'essai'].includes(id);

  return (
    <section ref={filmRef} aria-label="Du trajet au bilan" className="relative h-[850vh] bg-prune-950">
      <div id="essayer" className="absolute bottom-0 h-screen" />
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
        {/* La nuit, un voile garde le texte lisible devant les immeubles éclairés. */}
        <div
          className={`absolute inset-x-0 top-0 h-3/5 bg-gradient-to-b from-prune-950 to-transparent transition-opacity duration-500 ${
            place.night && isRoad ? 'opacity-80' : 'opacity-0'
          }`}
          aria-hidden="true"
        />
        <div aria-hidden="true">
          {LABELS.map((kind, index) => (
            <span
              key={index}
              ref={(element) => { labelRefs.current[index] = element; }}
              className={`pointer-events-none absolute left-0 top-0 whitespace-nowrap font-display font-semibold opacity-0 transition-opacity duration-300 ${LABEL_STYLES[kind]}`}
            >
              <span>
                <span data-name />{kind === 'peak' ? ' : ' : ' '}{kind !== 'town' && <b data-kilos />}
              </span>
            </span>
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

          {/* L'essai se pose sur le graphique de l'animation : la phrase change le pic du dernier mois. */}
          <div className={`absolute inset-x-5 bottom-14 transition duration-500 sm:inset-x-auto sm:bottom-auto sm:left-10 sm:top-[33vh] sm:w-[30rem] ${
            isTrying ? 'pointer-events-auto' : 'invisible translate-y-4 opacity-0'
          }`}
          >
            <div className="rounded-[2rem] bg-white p-5 text-prune-900 sm:p-8">
              <TripSentence id="demo" trip={trip} onChange={(values) => setTrip({ ...trip, ...values })} isCompact />
              <p className="mt-4 text-prune-500" aria-live="polite">
                {formatNumber(Number(trip.distance) || 0)} km × {formatNumber(EMISSION_FACTORS[trip.travelMode], 3)} ={' '}
                <strong className="text-prune-900">{formatNumber(kilos)} kg de CO₂</strong>
              </p>
            </div>
          </div>
          {!has3d && isTrying && <FlatMonths kilos={kilos} name={trip.destination} />}

          <p className={`absolute bottom-6 left-5 text-sm transition-opacity sm:left-10 ${isHero ? 'opacity-0' : ''}`}>Trajet d'exemple</p>
        </div>
      </div>
    </section>
  );
};

export default JourneyStory;
