import React from 'react';
import { formatNumber } from '../utils/journeys';
import TripTrace from './TripTrace';

const REFERENCE_KM = 500; // une trace pleine largeur dès cette distance

// Émissions estimées pendant la saisie, avec la trace que le trajet laissera.
const TripEstimate = ({ distance, emissions }) => (
  <div className="mt-6 rounded-2xl bg-prune-900 p-5 text-peche-200">
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <span className="font-semibold">Émissions estimées</span>
      <p className="chiffre text-2xl text-white">{formatNumber(emissions)} kg CO₂</p>
    </div>
    <TripTrace
      journey={{ distance, emissionsCo2: emissions }}
      longest={Math.max(REFERENCE_KM, distance)}
      className="mt-3"
    />
  </div>
);

export default TripEstimate;
