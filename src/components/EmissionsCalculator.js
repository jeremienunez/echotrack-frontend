import React, { useState } from 'react';
import { calculateEmissions, EMISSION_FACTORS, formatNumber, TRAVEL_MODES } from '../utils/journeys';

const MAX_DISTANCE = 800;
const HIGHEST_FACTOR = Math.max(...Object.values(EMISSION_FACTORS));

const MODES = [...TRAVEL_MODES].sort((a, b) => EMISSION_FACTORS[b.value] - EMISSION_FACTORS[a.value]);

// Même calcul que dans « Ajouter un trajet ».
const EmissionsCalculator = () => {
  const [distance, setDistance] = useState(200);

  return (
    <div className="rounded-2xl bg-white p-5 text-gray-900 sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor="calculator-distance" className="font-semibold">Distance du trajet</label>
        <output htmlFor="calculator-distance" className="text-2xl font-bold tabular-nums">{distance} km</output>
      </div>
      <input
        id="calculator-distance"
        type="range"
        min="5"
        max={MAX_DISTANCE}
        step="5"
        value={distance}
        onChange={(event) => setDistance(Number(event.target.value))}
        className="mt-4 h-2 w-full cursor-pointer accent-brand-700"
      />

      <dl className="mt-8 space-y-4 text-sm">
        {MODES.map(({ value, label }) => (
          <div key={value}>
            <div className="flex items-baseline justify-between gap-3">
              <dt>{label}</dt>
              <dd className="font-semibold tabular-nums">{formatNumber(calculateEmissions(distance, value))} kg</dd>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-gray-100" aria-hidden="true">
              <div
                className="h-2 rounded-full bg-brand-500"
                style={{ width: `${((EMISSION_FACTORS[value] * distance) / (HIGHEST_FACTOR * MAX_DISTANCE)) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
};

export default EmissionsCalculator;
