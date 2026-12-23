import React from 'react';
import { Bike, Car, Plane, TrainFront } from 'lucide-react';

export const SCENE_MODES = [
  { value: 'DRIVING', label: 'Voiture', Icon: Car },
  { value: 'TRAIN', label: 'Train', Icon: TrainFront },
  { value: 'PLANE', label: 'Avion', Icon: Plane },
  { value: 'BICYCLING', label: 'Vélo', Icon: Bike },
];

// Choix du véhicule de l'animation, posé sur un fond prune.
const ModeSwitch = ({ mode, onChange }) => (
  <div role="group" aria-label="Véhicule de l'animation" className="grid grid-cols-4 gap-1 rounded-xl bg-white/10 p-1">
    {SCENE_MODES.map(({ value, label, Icon }) => (
      <button
        key={value}
        type="button"
        aria-pressed={mode === value}
        onClick={() => onChange(value)}
        className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[13px] font-semibold transition-colors ${
          mode === value ? 'bg-citron-400 text-prune-900' : 'text-peche-200 hover:bg-white/10'
        }`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
        {label}
      </button>
    ))}
  </div>
);

export default ModeSwitch;
