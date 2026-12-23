import React, { useState } from 'react';
import { formatNumber, formatTotal } from '../utils/journeys';

const STEPS = [1, 2, 2.5, 5, 10];

// Première graduation « ronde » qui couvre la valeur en quatre intervalles au plus.
const niceStep = (highest) => {
  const rough = highest / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  return power * STEPS.find((step) => step * power >= rough);
};

// Au bord du graphique, l'étiquette s'aligne sur sa colonne pour ne pas en sortir.
const labelPlace = (order, last) => {
  if (order === 0) return 'left-0';
  return order === last ? 'right-0' : 'left-1/2 -translate-x-1/2';
};

const Column = ({ data, highest, order, last, isSelected, isDimmed, onSelect }) => {
  const [isPointed, setIsPointed] = useState(false);
  const { month, emissions, layers = [emissions] } = data;
  const shown = layers.filter((kg) => kg > 0);
  const point = () => setIsPointed(true);
  const leave = () => setIsPointed(false);
  const count = data.count ?? shown.length;

  const content = (
    <>
      <span className="relative flex min-h-0 w-full flex-1 flex-col-reverse">
        <span
          className={`pousse mx-auto flex w-full max-w-[3.5rem] flex-col-reverse gap-[2px] transition-opacity ${isDimmed ? 'opacity-35' : ''}`}
          style={{ height: `${(emissions / highest) * 100}%`, animationDelay: `${order * 60}ms` }}
        >
          {shown.map((kg, index) => (
            <span
              // L'ordre des étages est celui des trajets, il ne change pas pour un même mois.
              key={index}
              className="block min-h-[2px] w-full rounded-[3px] bg-trace-500"
              style={{ flexGrow: kg, flexBasis: 0 }}
            />
          ))}
        </span>
        {(isPointed || isSelected) && (
          <span
            className={`pointer-events-none absolute z-10 -translate-y-2 ${labelPlace(order, last)} whitespace-nowrap rounded-lg bg-prune-900 px-2.5 py-1.5 text-center text-sm font-semibold leading-tight text-white`}
            style={{ bottom: `${(emissions / highest) * 100}%` }}
          >
            {formatTotal(emissions)} kg
            {count > 0 && (
              <span className="block text-xs font-normal text-prune-200">{count} trajet{count > 1 ? 's' : ''}</span>
            )}
          </span>
        )}
      </span>
      <span className={`mt-2 rounded-md px-1.5 py-0.5 text-sm ${isSelected ? 'bg-citron-400 font-semibold text-prune-900' : 'text-prune-500'}`}>
        {month}
      </span>
    </>
  );

  const className = 'flex h-full min-w-0 flex-1 flex-col items-center rounded-lg';
  if (!onSelect) {
    return <div className={className} onPointerEnter={point} onPointerLeave={leave}>{content}</div>;
  }
  return (
    <button
      type="button"
      className={className}
      aria-pressed={isSelected}
      aria-label={`${month} : ${formatTotal(emissions)} kg de CO₂`}
      onClick={onSelect}
      onPointerEnter={point}
      onPointerLeave={leave}
      onFocus={point}
      onBlur={leave}
    >
      {content}
    </button>
  );
};

// data : [{ month, emissions, layers, count }], du mois le plus ancien au plus récent.
// layers : kg de chaque trajet, un étage par trajet. onSelect(index) rend les colonnes cliquables.
const MonthChart = ({ data, selected = null, onSelect, className = 'h-72' }) => {
  const peak = Math.max(0, ...data.map(({ emissions }) => emissions));
  const step = peak > 0 ? niceStep(peak) : 25;
  const ticks = Array.from({ length: Math.max(1, Math.ceil(peak / step)) + 1 }, (_, index) => index * step);
  const highest = ticks.at(-1);

  return (
    <>
      <div className={`flex pt-12 ${className}`} aria-hidden={onSelect ? undefined : true}>
        <div className="relative mb-8 w-10 flex-shrink-0 text-right text-[13px] tabular-nums text-prune-500" aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-2 translate-y-1/2" style={{ bottom: `${(tick / highest) * 100}%` }}>
              {formatNumber(tick)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="absolute inset-x-0 bottom-8 top-0" aria-hidden="true">
            {ticks.map((tick) => (
              <span
                key={tick}
                className={`absolute inset-x-0 border-t ${tick === 0 ? 'border-prune-900' : 'border-prune-100'}`}
                style={{ bottom: `${(tick / highest) * 100}%` }}
              />
            ))}
          </div>
          <div className="relative flex h-full gap-2 sm:gap-4">
            {data.map((month, index) => (
              <Column
                key={month.month}
                data={month}
                highest={highest}
                order={index}
                last={data.length - 1}
                isSelected={selected === index}
                isDimmed={selected !== null && selected !== index}
                onSelect={onSelect && (() => onSelect(index))}
              />
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>Émissions de CO₂ par mois, en kg</caption>
        <tbody>
          {data.map(({ month, emissions }) => (
            <tr key={month}>
              <th scope="row">{month}</th>
              <td>{formatNumber(emissions)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
};

export default MonthChart;
