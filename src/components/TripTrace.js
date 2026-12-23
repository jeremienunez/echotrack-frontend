import React from 'react';
import { intensityOf } from '../utils/journeys';

const PIXELS_PER_FACTOR = 104; // 0,25 kg par km donne un trait de 26 px
const MIN_WIDTH = 6; // en %

// La signature d'un trajet : longueur = distance, hauteur = CO₂ par kilomètre, donc surface = CO₂.
// longest : distance qui occupe toute la largeur.
const TripTrace = ({ journey, longest, className = '' }) => {
  const intensity = intensityOf(journey);
  const width = `${Math.max(MIN_WIDTH, (journey.distance / longest) * 100)}%`;

  return (
    <span className={`flex h-7 items-center ${className}`} aria-hidden="true">
      {intensity === 0 ? (
        <span className="deroule block border-t-4 border-dotted border-pin-600" style={{ width }} />
      ) : (
        <span
          className="deroule block rounded-[3px] bg-trace-500"
          style={{ width, height: `${Math.min(28, Math.max(3, intensity * PIXELS_PER_FACTOR))}px` }}
        />
      )}
    </span>
  );
};

export default TripTrace;
