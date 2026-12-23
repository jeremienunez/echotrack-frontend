import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

// Vrai quand l'appareil demande moins de mouvement. Sans matchMedia, on considère que non.
export const useReducedMotion = () => {
  const [isReduced, setIsReduced] = useState(() => window.matchMedia?.(QUERY).matches ?? false);

  useEffect(() => {
    const query = window.matchMedia?.(QUERY);
    if (!query) return undefined;
    const update = () => setIsReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return isReduced;
};
