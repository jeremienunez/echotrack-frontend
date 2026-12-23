import React, { useState } from 'react';
import { calculateEmissions, formatNumber } from '../utils/journeys';
import TripTrace from './TripTrace';
import { DeleteButton } from './ui/DeleteButton';

const SWAPS = [
  { mode: 'TRAIN', label: 'En train' },
  { mode: 'TRANSIT', label: 'En bus' },
  { mode: 'BICYCLING', label: 'À vélo' },
];

const formatDay = (date, now = new Date()) => new Date(date).toLocaleDateString('fr-FR', {
  day: 'numeric', month: 'long', year: new Date(date).getFullYear() === now.getFullYear() ? undefined : 'numeric',
});

// Un trajet ouvert : « Et si ? » le rejoue dans un autre mode, la trace se réduit sous les yeux.
const TripRow = ({ journey, longest, onDelete }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [swap, setSwap] = useState(null);
  const { startLocation, endLocation, distance, emissionsCo2, startTime } = journey;
  const swapped = swap ? Math.min(emissionsCo2, calculateEmissions(distance, swap)) : emissionsCo2;
  const saved = emissionsCo2 - swapped;

  const toggle = () => {
    setIsOpen(!isOpen);
    setSwap(null);
  };

  return (
    <li>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-end gap-x-6 gap-y-2 rounded-2xl py-5 text-left sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_7rem]"
      >
        <span>
          <span className="block break-words text-lg font-semibold">{startLocation} → {endLocation}</span>
          <span className="block text-prune-500">{formatNumber(distance)} km, le {formatDay(startTime)}</span>
        </span>
        <span className="chiffre whitespace-nowrap text-right text-xl sm:order-last">{formatNumber(swapped)} kg</span>
        <TripTrace journey={{ distance, emissionsCo2: swapped }} longest={longest} className="col-span-2 sm:col-span-1" />
      </button>

      {isOpen && (
        <div className="arrive flex flex-wrap items-center gap-2 pb-6">
          {emissionsCo2 > 0 && (
            <>
              <span className="mr-1">Et si ?</span>
              {SWAPS.map(({ mode, label }) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={swap === mode}
                  onClick={() => setSwap(swap === mode ? null : mode)}
                  className="min-h-11 rounded-full bg-prune-100 px-4 font-semibold transition-colors hover:bg-prune-200 aria-pressed:bg-prune-900 aria-pressed:text-white"
                >
                  {label}
                </button>
              ))}
            </>
          )}
          <div className="flex min-h-11 w-full items-center justify-between gap-4 sm:w-auto sm:flex-1 sm:pl-2">
            <p aria-live="polite">
              {swap && (saved > 0 ? `${formatNumber(saved)} kg de moins.` : 'Ce trajet fait déjà aussi bien.')}
            </p>
            <DeleteButton label={`le trajet ${startLocation} – ${endLocation}`} onDelete={() => onDelete(journey.id)} />
          </div>
        </div>
      )}
    </li>
  );
};

const TripList = ({ journeys, onDelete }) => {
  const longest = Math.max(...journeys.map(({ distance }) => distance));
  return (
    <ul className="divide-y divide-prune-100">
      {journeys.map((journey) => <TripRow key={journey.id} journey={journey} longest={longest} onDelete={onDelete} />)}
    </ul>
  );
};

export default TripList;
