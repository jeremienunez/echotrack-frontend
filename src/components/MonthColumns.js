import React, { useEffect, useRef, useState } from 'react';
import { formatNumber, formatTotal } from '../utils/journeys';
import { useReducedMotion } from '../utils/useReducedMotion';
import { canUse3d } from '../utils/webgl';

const GROW_SECONDS = 1.1;

// Dessine les colonnes en 3D, et ne travaille que pendant une animation.
const useColumns3d = ({ canvasRef, months, selected, isCalm }) => {
  const [isFlat, setIsFlat] = useState(() => !canUse3d());
  const selectedRef = useRef(selected);
  const wakeRef = useRef(() => {});
  const signature = JSON.stringify(months.map(({ layers }) => layers));

  useEffect(() => {
    selectedRef.current = selected;
    wakeRef.current();
  }, [selected]);

  useEffect(() => {
    if (isFlat) return undefined;
    const canvas = canvasRef.current;
    const layers = JSON.parse(signature);
    let isGone = false;
    let scene = null;
    let frame = 0;
    let started = null;
    let last = 0;
    let observer = null;
    const heats = layers.map((_, index) => (index === selectedRef.current ? 1 : 0));

    const paint = (now) => {
      started ??= now;
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;
      const grow = isCalm ? 1 : Math.min(1, (now - started) / 1000 / GROW_SECONDS);
      let isMoving = grow < 1;
      heats.forEach((heat, index) => {
        const goal = index === selectedRef.current ? 1 : 0;
        const next = isCalm || Math.abs(goal - heat) < 0.01 ? goal : heat + (goal - heat) * Math.min(1, delta * 10);
        heats[index] = next;
        if (next !== goal) isMoving = true;
      });
      scene.render({ grow, heats });
      frame = isMoving ? requestAnimationFrame(paint) : 0;
    };
    const wake = () => {
      if (!frame && scene && !isGone) frame = requestAnimationFrame(paint);
    };

    import('../scene3d/months').then(({ createMonths }) => {
      if (isGone) return;
      scene = createMonths({ canvas, months: layers.map((kilos) => ({ layers: kilos })) });
      const fit = () => {
        const { width, height } = canvas.getBoundingClientRect();
        if (!width || !height) return;
        scene.resize(width, height, Math.min(window.devicePixelRatio, 2));
        wake();
      };
      observer = new ResizeObserver(fit);
      observer.observe(canvas);
      wakeRef.current = wake;
      fit();
    }).catch(() => setIsFlat(true));

    return () => {
      isGone = true;
      wakeRef.current = () => {};
      cancelAnimationFrame(frame);
      observer?.disconnect();
      scene?.dispose();
    };
  }, [canvasRef, signature, isCalm, isFlat]);

  return isFlat;
};

// months : [{ month, emissions, layers }], du plus ancien au plus récent. Toucher une colonne choisit son mois.
const MonthColumns = ({ months, selected, onSelect, className = 'h-72' }) => {
  const canvasRef = useRef(null);
  const isCalm = useReducedMotion();
  const isFlat = useColumns3d({ canvasRef, months, selected, isCalm });
  const peak = Math.max(1, ...months.map(({ emissions }) => emissions));

  return (
    <div className={`relative ${className}`}>
      {!isFlat && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />}
      <div className="absolute inset-0 flex" role="group" aria-label="Choisir un mois">
        {months.map(({ month, emissions }, index) => (
          <button
            key={month}
            type="button"
            aria-pressed={selected === index}
            aria-label={`${month} : ${formatTotal(emissions)} kg de CO₂`}
            onClick={() => onSelect(index)}
            className="group flex min-w-0 flex-1 flex-col items-center justify-end rounded-2xl"
          >
            {isFlat && (
              <span
                className={`mb-3 w-3/5 rounded-xl transition-colors ${selected === index ? 'bg-trace-500' : 'bg-white'}`}
                style={{ height: `${Math.max(3, (emissions / peak) * 72)}%` }}
              />
            )}
            <span className={`rounded-full px-2.5 py-1 text-sm transition-colors sm:text-base ${
              selected === index ? 'bg-prune-900 font-semibold text-white' : 'text-prune-500 group-hover:text-prune-900'
            }`}
            >
              {month}
            </span>
          </button>
        ))}
      </div>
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

export default MonthColumns;
