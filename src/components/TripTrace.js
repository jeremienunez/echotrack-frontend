import React from 'react';
import { intensityOf } from '../utils/journeys';

const PIXELS_PER_FACTOR = 104; // 0,25 kg par km donne un trait de 26 px
const MIN_WIDTH = 4; // en %

// La signature d'un trajet : longueur = distance, hauteur = CO₂ par kilomètre, donc surface = CO₂.
// longest : distance qui occupe toute la largeur. Sans CO₂, il ne reste qu'un pointillé.
const TripTrace = ({ journey, longest, className = '' }) => {
  const intensity = intensityOf(journey);
  const width = `${Math.max(MIN_WIDTH, (journey.distance / longest) * 100)}%`;

  return (
    <span className={`flex h-7 items-end ${className}`} aria-hidden="true">
      {intensity === 0 ? (
        <span className="block border-t-2 border-dotted border-prune-400 transition-[width] duration-500" style={{ width }} />
      ) : (
        <span
          className="deroule block rounded-md bg-trace-500 transition-[width,height] duration-500"
          style={{ width, height: `${Math.min(28, Math.max(3, intensity * PIXELS_PER_FACTOR))}px` }}
        />
      )}
    </span>
  );
};

export default TripTrace;
