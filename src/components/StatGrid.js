import React from 'react';

// stats : [{ label, value, unit, hint }]. value vaut « — » tant que la donnée n'est pas là.
const StatGrid = ({ stats, isLoading }) => (
  <div className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-prune-100 lg:grid-cols-4">
    {stats.map(({ label, value, unit, hint }) => (
      <div key={label} className="bg-white p-4 sm:p-6">
        <p className="text-prune-500">{label}</p>
        <p className="chiffre mt-1.5 text-2xl sm:text-3xl">
          {value}
          {unit && <span className="text-base text-prune-500"> {unit}</span>}
        </p>
        <p className="mt-1 min-h-6 text-sm text-prune-500">
          {isLoading ? <span className="attente mt-1.5 h-3 w-24" aria-hidden="true" /> : hint}
        </p>
      </div>
    ))}
  </div>
);

export default StatGrid;
