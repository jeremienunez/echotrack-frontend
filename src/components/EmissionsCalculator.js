import React, { useState } from 'react';
import { calculateEmissions, EMISSION_FACTORS, formatNumber, TRAVEL_MODES } from '../utils/journeys';
import TripTrace from './TripTrace';

const MAX_DISTANCE = 800;

const MODES = [...TRAVEL_MODES].sort((a, b) => EMISSION_FACTORS[b.value] - EMISSION_FACTORS[a.value]);

// Même calcul que dans « Ajouter un trajet ». Longueur du trait : la distance. Hauteur : le facteur du mode.
const EmissionsCalculator = () => {
  const [distance, setDistance] = useState(200);

  return (
    <div className="mt-12 rounded-3xl bg-white p-5 text-prune-900 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <label htmlFor="calculator-distance" className="font-semibold">Distance du trajet</label>
        <output htmlFor="calculator-distance" className="chiffre text-3xl sm:text-4xl">{distance} km</output>
      </div>
      <input
        id="calculator-distance"
        type="range"
        min="5"
        max={MAX_DISTANCE}
        step="5"
        value={distance}
        onChange={(event) => setDistance(Number(event.target.value))}
        className="curseur mt-2 text-prune-900"
      />

      <dl className="mt-6 divide-y divide-prune-100">
        {MODES.map(({ value, label }) => (
          <div key={value} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 py-3 sm:grid-cols-[13rem_7rem_minmax(0,1fr)]">
            <dt>{label}</dt>
            <dd className="text-right font-semibold tabular-nums">{formatNumber(calculateEmissions(distance, value))} kg</dd>
            <TripTrace
              journey={{ distance, emissionsCo2: distance * EMISSION_FACTORS[value] }}
              longest={MAX_DISTANCE}
              className="col-span-2 sm:col-span-1"
            />
          </div>
        ))}
      </dl>
    </div>
  );
};

export default EmissionsCalculator;
