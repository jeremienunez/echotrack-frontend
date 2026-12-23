import React from 'react';

// Le chiffre principal d'un tableau de bord. value : null tant qu'il n'est pas connu.
const Headline = ({ value, unit = 'kg', caption, isLoading, children }) => (
  <>
    <p className="chiffre text-5xl text-white sm:text-7xl">
      {value === null ? '—' : value}
      {value !== null && <span className="text-2xl text-peche-200 sm:text-3xl"> {unit}</span>}
    </p>
    <p className="mt-3 text-lg">{isLoading ? 'Chargement...' : caption}</p>
    {children}
  </>
);

export default Headline;
