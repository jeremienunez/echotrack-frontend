import React from 'react';
import { Link } from 'react-router-dom';
import { drawJourney } from '../scene/journey';
import SceneStill from '../scene/SceneStill';
import { buttonClass } from '../components/ui/Button';

// Le bout du ruban : la route s'arrête là.
const drawEnd = (ctx, size, font) => drawJourney(ctx, size, {
  travel: 1, mode: 'BICYCLING', font, anchorY: size.width < 760 ? 0.72 : 0.6,
});

const NotFound = () => (
  <main className="sur-prune relative min-h-screen overflow-hidden bg-prune-950 text-peche-200">
    <SceneStill draw={drawEnd} className="absolute inset-0 h-full w-full" />
    <div className="relative mx-auto max-w-7xl px-5 pt-24 sm:px-8 sm:pt-36">
      <h1 className="titre max-w-md text-4xl sm:text-6xl">Page introuvable</h1>
      <p className="mt-5 max-w-sm text-lg">La route s'arrête ici : cette adresse n'existe pas ou n'existe plus.</p>
      <Link to="/" className={buttonClass('accent', 'mt-8 px-6 py-3')}>Retour à l'accueil</Link>
    </div>
  </main>
);

export default NotFound;
