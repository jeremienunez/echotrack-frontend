import React from 'react';
import { calculateEmissions, formatNumber } from '../utils/journeys';
import ModePicker from './ModePicker';
import TripTrace from './TripTrace';

const REFERENCE_KM = 500; // une trace pleine largeur dès cette distance

const Blank = ({ label, value, placeholder, onChange, ...props }) => (
  <span className="blanc">
    <span className="invisible whitespace-pre" aria-hidden="true">{value || placeholder}</span>
    <input
      aria-label={label}
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      autoComplete="off"
      {...props}
    />
  </span>
);

// Un trajet écrit comme une phrase à trous. onChange reçoit le champ modifié : { distance: '470' }.
// isCompact : la phrase et le mode seulement, en plus petit, quand le résultat se lit ailleurs.
const TripSentence = ({ id, trip, onChange, isCompact = false }) => {
  const distance = Number(trip.distance);
  const emissions = distance > 0 ? calculateEmissions(distance, trip.travelMode) : null;
  const set = (field) => (value) => onChange({ [field]: value });

  return (
    <>
      <p className={`titre !leading-[1.45] ${isCompact ? 'text-2xl sm:text-3xl' : 'text-[2rem] sm:text-5xl'}`}>
        De{' '}
        <Blank label="Départ" value={trip.origin} placeholder="Nice" onChange={set('origin')} pattern=".*\S.*" maxLength={255} required />
        {' '}à{' '}
        <Blank label="Arrivée" value={trip.destination} placeholder="Lyon" onChange={set('destination')} pattern=".*\S.*" maxLength={255} required />
        , <span className="whitespace-nowrap">
          <Blank
            label="Distance (km)"
            value={trip.distance}
            placeholder="470"
            onChange={set('distance')}
            type="number"
            inputMode="decimal"
            min="0.1"
            step="0.1"
            required
          />
          {' '}km
        </span>
      </p>

      <ModePicker
        name={`${id}-mode`}
        legend="Mode de transport"
        value={trip.travelMode}
        onChange={set('travelMode')}
        className={isCompact ? 'mt-4' : 'mt-7'}
      />

      {!isCompact && <div className="mt-8">
        <p className="chiffre text-4xl sm:text-5xl" aria-live="polite">
          {emissions === null ? <span className="text-prune-300">0 kg</span> : `${formatNumber(emissions)} kg`}
          <span className="font-sans text-base font-normal tracking-normal text-prune-500"> de CO₂</span>
        </p>
        <div className="mt-3 h-8">
          {emissions !== null && (
            <TripTrace journey={{ distance, emissionsCo2: emissions }} longest={Math.max(REFERENCE_KM, distance)} />
          )}
        </div>
      </div>}
    </>
  );
};

export default TripSentence;
