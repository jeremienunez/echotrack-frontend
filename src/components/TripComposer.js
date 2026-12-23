import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { formatNumber, TRAVEL_MODES } from '../utils/journeys';
import { parseTripPhrase } from '../utils/tripPhrase';

const describe = ({ origin, destination, distance, hasTravelMode, travelMode }) => [
  origin && `${origin} → ${destination}`,
  distance && `${formatNumber(Number(distance))} km`,
  hasTravelMode && TRAVEL_MODES.find(({ value }) => value === travelMode).label.toLowerCase(),
].filter(Boolean).join(', ');

// Une seule porte d'entrée pour ajouter un trajet : on écrit ce qu'on veut, ou rien, puis on appuie.
// onOpen reçoit ce qui a été compris, ou null quand le champ est vide.
const TripComposer = ({ onOpen, disabled }) => {
  const [phrase, setPhrase] = useState('');
  const isEmpty = phrase.trim() === '';
  const understood = isEmpty ? '' : describe(parseTripPhrase(phrase));

  const handleSubmit = (event) => {
    event.preventDefault();
    onOpen(isEmpty ? null : parseTripPhrase(phrase));
    setPhrase('');
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-[2rem] bg-prune-900 p-2 text-white shadow-xl shadow-prune-900/25">
      {understood && (
        <p className="px-4 pb-2 pt-2 text-prune-200" aria-live="polite">{understood}</p>
      )}
      <div className="flex items-center gap-2">
        <input
          type="text"
          autoComplete="off"
          aria-label="Votre trajet en une phrase"
          placeholder="Ex. Nice Lyon en train"
          value={phrase}
          disabled={disabled}
          onChange={(event) => setPhrase(event.target.value)}
          className="h-12 min-w-0 flex-1 bg-transparent px-4 text-lg placeholder:text-prune-300 focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Ajouter un trajet"
          disabled={disabled}
          className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-full bg-white text-prune-900 transition hover:bg-prune-100 active:scale-95 disabled:opacity-40"
        >
          <Plus className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
};

export default TripComposer;
