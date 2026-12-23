import React, { useEffect, useRef, useState } from 'react';
import { PLACES, profileOf, summitOf, topDayOf } from '../scene3d/ridge';
import { formatNumber, formatTotal } from '../utils/journeys';
import { useReducedMotion } from '../utils/useReducedMotion';
import { canUse3d } from '../utils/webgl';

const GROW_SECONDS = 1.4;

// Dessine les crêtes en 3D, et ne travaille que pendant une animation. La même scène sert tant que le nombre de mois ne change pas.
const useRidges3d = ({ canvasRef, nameRefs, peakRef, months, selected, isCalm }) => {
  const [isFlat, setIsFlat] = useState(() => !canUse3d());
  const count = months.length;
  const signature = JSON.stringify(months.map(({ trips }) => ({ trips })));
  const wanted = useRef({ selected, signature });
  const sceneRef = useRef(null); // { wake, pick }

  useEffect(() => {
    wanted.current = { selected, signature };
    sceneRef.current?.wake();
  }, [selected, signature]);

  useEffect(() => {
    if (isFlat) return undefined;
    const canvas = canvasRef.current;
    let isGone = false;
    let scene = null;
    let frame = 0;
    let started = null;
    let last = 0;
    let observer = null;
    let drawn = null;
    let shown = [];
    const heats = Array.from({ length: count }, (_, index) => (index === wanted.current.selected ? 1 : 0));

    const paint = (now) => {
      started ??= now;
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (drawn !== wanted.current.signature) {
        drawn = wanted.current.signature;
        shown = JSON.parse(drawn);
        scene.setMonths(shown);
      }
      const grow = isCalm ? 1 : Math.min(1, (now - started) / 1000 / GROW_SECONDS);
      let isMoving = grow < 1;
      heats.forEach((heat, index) => {
        const goal = index === wanted.current.selected ? 1 : 0;
        const next = isCalm || Math.abs(goal - heat) < 0.01 ? goal : heat + (goal - heat) * Math.min(1, delta * 10);
        heats[index] = next;
        if (next !== goal) isMoving = true;
      });
      if (scene.render({ grow, heats, ease: isCalm ? 1 : Math.min(1, delta * 8) })) isMoving = true;
      scene.starts().forEach(({ x, y }, index) => {
        const name = nameRefs.current[index];
        if (name) name.style.transform = `translate(${x}px, ${y}px) translate(-100%, -50%)`;
      });
      const top = topDayOf(shown[wanted.current.selected].trips);
      if (peakRef.current && top) {
        const { x, y } = scene.above(wanted.current.selected, top.place);
        peakRef.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      }
      frame = isMoving ? requestAnimationFrame(paint) : 0;
    };
    const wake = () => {
      if (!frame && scene && !isGone) frame = requestAnimationFrame(paint);
    };
    const goFlat = () => { if (!isGone) setIsFlat(true); };
    canvas.addEventListener('webglcontextlost', goFlat);

    import('../scene3d/months').then(({ createMonths }) => {
      if (isGone) return;
      scene = createMonths({ canvas, count });
      const fit = () => {
        const { width, height } = canvas.getBoundingClientRect();
        if (!width || !height) return;
        scene.resize(width, height, Math.min(window.devicePixelRatio, 2), { margin: width < 500 ? 82 : 104, headroom: 34 });
        wake();
      };
      observer = new ResizeObserver(fit);
      observer.observe(canvas);
      sceneRef.current = { wake, pick: scene.pick };
      fit();
    }).catch(goFlat);

    return () => {
      isGone = true;
      sceneRef.current = null;
      canvas.removeEventListener('webglcontextlost', goFlat);
      cancelAnimationFrame(frame);
      observer?.disconnect();
      scene?.dispose();
    };
  }, [canvasRef, nameRefs, peakRef, count, isCalm, isFlat]);

  // Le mois sous le pointeur, ou -1.
  const pick = ({ nativeEvent: { offsetX, offsetY } }) => sceneRef.current?.pick(offsetX, offsetY) ?? -1;
  return { isFlat, pick };
};

// Sans 3D, la même crête en dessin à plat, dans un cadre de 100 sur 100.
const pathOf = (profile, peak) => {
  const points = Array.from(profile, (kilos, index) => `${((index / (PLACES - 1)) * 100).toFixed(1)} ${(98 - (kilos / peak) * 94).toFixed(1)}`);
  return `M0 100L${points.join('L')}L100 100Z`;
};

const FlatRidge = ({ profile, peak, isSelected }) => (
  <svg
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    className="pointer-events-none absolute bottom-0 left-24 right-0 h-[320%] w-[calc(100%-6rem)]"
    aria-hidden="true"
  >
    <path d={pathOf(profile, peak)} className={`stroke-argile ${isSelected ? 'fill-trace-500' : 'fill-white'}`} vectorEffect="non-scaling-stroke" strokeWidth="1.5" />
  </svg>
);

// months : [{ month, emissions, trips }], du plus ancien au plus récent, trips étant les pics de chaque crête (voir scene3d/ridge.js).
// Le nom d'un mois, ou sa crête, choisit ce mois. Le plus gros jour du mois choisi porte sa date et ses kilos.
const MonthRidges = ({ months, selected, onSelect, className = 'h-80' }) => {
  const canvasRef = useRef(null);
  const nameRefs = useRef([]);
  const peakRef = useRef(null);
  const isCalm = useReducedMotion();
  const { isFlat, pick } = useRidges3d({ canvasRef, nameRefs, peakRef, months, selected, isCalm });
  const top = topDayOf(months[selected].trips);
  const profiles = isFlat ? months.map(({ trips }) => profileOf(trips)) : [];
  const peak = Math.max(1, ...profiles.map((profile) => summitOf(profile).kilos));

  const choose = (event) => {
    const index = pick(event);
    if (index >= 0) onSelect(index);
  };

  return (
    <div className={`relative ${className}`}>
      {!isFlat && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          onClick={choose}
          onPointerMove={(event) => { event.currentTarget.style.cursor = pick(event) >= 0 ? 'pointer' : ''; }}
          aria-hidden="true"
        />
      )}
      <div
        className={isFlat ? 'absolute inset-x-0 bottom-0 flex h-3/4 flex-col' : 'pointer-events-none absolute inset-0'}
        role="group"
        aria-label="Choisir un mois"
      >
        {months.map(({ month, emissions }, index) => (
          <button
            key={month}
            ref={(element) => { nameRefs.current[index] = element; }}
            type="button"
            aria-pressed={selected === index}
            aria-label={`${month} : ${formatTotal(emissions)} kg de CO₂`}
            onClick={() => onSelect(index)}
            className={`text-left ${isFlat ? 'relative flex min-h-0 flex-1 items-end' : 'pointer-events-auto absolute left-0 top-0'}`}
          >
            {isFlat && <FlatRidge profile={profiles[index]} peak={peak} isSelected={selected === index} />}
            <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-sm leading-5 transition-colors ${
              selected === index ? 'bg-prune-900 text-white' : 'text-prune-500 hover:text-prune-900'
            }`}
            >
              {month} <b className="font-semibold tabular-nums">{formatNumber(emissions, 0)}</b>
            </span>
          </button>
        ))}
      </div>
      {!isFlat && top?.name && (
        <p ref={peakRef} className="etiquette pointer-events-none absolute left-0 top-0" aria-hidden="true">
          <span>{top.name} : <b>{formatNumber(top.kilos, 0)} kg</b></span>
        </p>
      )}
      <table className="sr-only">
        <caption>Émissions de CO₂ par mois, en kg</caption>
        <tbody>
          {months.map(({ month, emissions }) => (
            <tr key={month}>
              <th scope="row">{month}</th>
              <td>{formatNumber(emissions)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default MonthRidges;
