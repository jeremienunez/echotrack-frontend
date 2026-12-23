import React from 'react';

// stats : [{ label, value, unit, hint }]. value vaut « — » tant que la donnée n'est pas là.
const StatGrid = ({ stats }) => (
  <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-gray-200 bg-gray-200 lg:grid-cols-4">
    {stats.map(({ label, value, unit, hint }) => (
      <div key={label} className="bg-white p-4 sm:p-6">
        <p className="text-sm text-gray-600">{label}</p>
        <p className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          {value}
          {unit && <span className="text-base font-medium text-gray-500"> {unit}</span>}
        </p>
        <p className="mt-1 min-h-5 text-sm text-gray-500">{hint}</p>
      </div>
    ))}
  </div>
);

export default StatGrid;
