import React, { useState } from 'react';
import { Bike, Bus, TrainFront } from 'lucide-react';
import { formatTotal, replayWith, totalEmissions } from '../utils/journeys';

const CHOICES = [
  { value: 'TRAIN', label: 'En train', Icon: TrainFront },
  { value: 'TRANSIT', label: 'En bus', Icon: Bus },
  { value: 'BICYCLING', label: 'À vélo', Icon: Bike },
];

// « Et si ? » : les trajets d'un mois, rejoués dans un autre mode avec les facteurs de l'application.
const WhatIf = ({ journeys, period }) => {
  const [mode, setMode] = useState(null);
  const actual = totalEmissions(journeys);
  const replayed = mode ? totalEmissions(replayWith(journeys, mode)) : actual;
  const saved = actual - replayed;

  if (actual === 0) {
    return <p className="py-6 text-prune-500">Rien à rejouer : aucune émission {period}.</p>;
  }

  return (
    <div className="flex flex-1 flex-col">
      <div role="group" aria-label="Rejouer les trajets" className="grid grid-cols-3 gap-2">
        {CHOICES.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => setMode(mode === value ? null : value)}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border-2 px-1 py-2 text-sm font-semibold transition-colors ${
              mode === value ? 'border-prune-900 bg-citron-400' : 'border-prune-100 bg-white hover:border-prune-300'
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {/* La boîte entière est le mois réel, la partie pleine ce qu'il en resterait. */}
      <div className="relative mt-5 min-h-28 flex-1 overflow-hidden rounded-xl border-2 border-dashed border-trace-300" aria-hidden="true">
        <span
          className="absolute inset-x-0 bottom-0 bg-trace-500 transition-[height] duration-700 ease-out"
          style={{ height: `${(replayed / actual) * 100}%` }}
        />
      </div>

      <p className="mt-4" aria-live="polite">
        <span className="chiffre block text-2xl">{formatTotal(replayed)} kg</span>
        <span className="text-prune-500">
          {mode && saved > 0 && `${formatTotal(saved)} kg de moins ${period}.`}
          {mode && saved === 0 && `Rien à gagner : vos trajets font déjà aussi bien ${period}.`}
          {!mode && `C'est votre total ${period}. Choisissez un mode pour rejouer vos trajets.`}
        </span>
      </p>
    </div>
  );
};

export default WhatIf;
