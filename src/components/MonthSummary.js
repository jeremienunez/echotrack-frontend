import React from 'react';
import { formatTotal } from '../utils/journeys';
import MonthRidges from './MonthRidges';

// Rien le mois d'avant : il n'y a rien à comparer.
const compare = (kg, before) => {
  if (!before?.emissions) return null;
  const gap = Math.round(kg - before.emissions);
  if (gap === 0) return `Autant qu'en ${before.name}.`;
  return `${formatTotal(Math.abs(gap))} kg de ${gap < 0 ? 'moins' : 'plus'} qu'en ${before.name}.`;
};

// Le haut d'un tableau de bord : un mois, un chiffre, une comparaison, et les crêtes pour changer de mois.
// months : [{ month, name, emissions, trips }], ou null tant que les chiffres ne sont pas là.
// title : titre de la page, pour les lecteurs d'écran. caption remplace la comparaison.
const MonthSummary = ({ title, months, selected, onSelect, caption, emptyMonths }) => {
  const shown = months ?? emptyMonths;
  const before = months?.[selected - 1];
  const kg = months?.[selected].emissions;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8 text-center sm:px-8 sm:pt-12">
      <h1 className="sr-only">{title}</h1>
      <h2 className="text-lg first-letter:uppercase">{shown[selected].name}</h2>
      <p className="chiffre mt-1 text-[4.25rem] leading-none sm:text-8xl">
        {months ? formatTotal(kg) : '—'}
        {months && <span className="text-3xl sm:text-4xl"> kg</span>}
      </p>
      <p className="mt-4 min-h-7 text-lg text-prune-500">
        {caption ?? (compare(kg, before) || 'de CO₂')}
      </p>
      <MonthRidges months={shown} selected={selected} onSelect={onSelect} className="mt-2 h-[21rem] sm:h-[26rem]" />
    </div>
  );
};

export default MonthSummary;
