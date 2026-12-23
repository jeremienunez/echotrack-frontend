import React from 'react';
import { Bike, Bus, Car, Footprints, Plane, TrainFront } from 'lucide-react';

const MODES = {
  DRIVING: { label: 'Voiture', Icon: Car },
  TRAIN: { label: 'Train', Icon: TrainFront },
  TRANSIT: { label: 'Bus', Icon: Bus },
  PLANE: { label: 'Avion', Icon: Plane },
  BICYCLING: { label: 'Vélo', Icon: Bike },
  WALKING: { label: 'À pied', Icon: Footprints },
};

// Choix du véhicule : une icône, un nom. onChange reçoit le mode de l'API.
const ModePicker = ({ name, legend, value, onChange, modes = Object.keys(MODES), className = '' }) => (
  <fieldset className={className}>
    <legend className="sr-only">{legend}</legend>
    <div className="flex justify-between gap-1 sm:justify-start sm:gap-2">
      {modes.map((mode) => {
        const { label, Icon } = MODES[mode];
        return (
          <label
            key={mode}
            className="group flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1.5 text-[13px] sm:max-w-20"
          >
            <input
              type="radio"
              name={name}
              value={mode}
              checked={value === mode}
              onChange={() => onChange(mode)}
              className="peer sr-only"
            />
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-prune-900 transition-colors group-hover:bg-prune-100 peer-checked:bg-prune-900 peer-checked:text-white peer-checked:ring-1 peer-checked:ring-white/40 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 sm:h-14 sm:w-14">
              <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </span>
            {label}
          </label>
        );
      })}
    </div>
  </fieldset>
);

export default ModePicker;
