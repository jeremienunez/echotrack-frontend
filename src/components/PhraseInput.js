import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { calculateEmissions, formatDuration, formatNumber, TRAVEL_MODES } from '../utils/journeys';
import { parseTripPhrase } from '../utils/tripPhrase';

const EXAMPLE = 'Nice Lyon 470 km en train hier à 8h, 4h30';

const formatStart = (startTime) => new Date(startTime).toLocaleString('fr-FR', {
  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

// Ce qui a été compris, dans l'ordre où on le lit.
const describe = (trip) => [
  { label: 'Trajet', value: trip.origin && `${trip.origin} → ${trip.destination}` },
  { label: 'Distance', value: trip.distance && `${formatNumber(Number(trip.distance))} km` },
  {
    label: 'Mode',
    value: trip.hasTravelMode && TRAVEL_MODES.find(({ value }) => value === trip.travelMode).label,
  },
  { label: 'Départ', value: trip.startTime && formatStart(trip.startTime) },
  { label: 'Durée', value: trip.duration && formatDuration(Number(trip.duration)) },
];

// Un trajet en une phrase. onSubmit reçoit le trajet lu ; sans lui, le champ montre seulement ce qu'il comprend.
const PhraseInput = ({ id, onSubmit, initialPhrase = '', disabled = false }) => {
  const [phrase, setPhrase] = useState(initialPhrase);
  const trip = parseTripPhrase(phrase);
  const isEmpty = phrase.trim() === '';
  const kg = trip.distance ? calculateEmissions(Number(trip.distance), trip.travelMode) : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!onSubmit) return;
    onSubmit(trip);
    setPhrase('');
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <label htmlFor={id} className="block font-semibold">Écrivez votre trajet en une phrase</label>
      <div className="mt-2 flex items-center gap-2 rounded-2xl border-2 border-prune-900 bg-white p-1.5 text-prune-900 focus-within:ring-4 focus-within:ring-citron-400">
        <input
          id={id}
          type="text"
          autoComplete="off"
          value={phrase}
          placeholder={EXAMPLE}
          onChange={(event) => setPhrase(event.target.value)}
          className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base placeholder:text-prune-400 focus:outline-none sm:text-lg"
        />
        {onSubmit && (
          <button
            type="submit"
            disabled={disabled || isEmpty}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-citron-400 px-4 font-semibold hover:bg-citron-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="sr-only sm:not-sr-only">Vérifier</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>
      {!isEmpty && (
        <ul className="mt-3 flex flex-wrap gap-2 text-sm" aria-label="Ce qui est compris">
          {describe(trip).map(({ label, value }) => (
            <li
              key={label}
              className={`rounded-lg px-2.5 py-1.5 ${value ? 'bg-prune-900 text-white' : 'border border-dashed border-prune-400 text-prune-600'}`}
            >
              {value || `${label} ?`}
            </li>
          ))}
          {kg !== null && (
            <li className="rounded-lg bg-trace-500 px-2.5 py-1.5 font-semibold text-prune-950">{formatNumber(kg)} kg CO₂</li>
          )}
        </ul>
      )}
    </form>
  );
};

export default PhraseInput;
