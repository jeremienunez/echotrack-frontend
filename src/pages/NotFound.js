import React from 'react';
import { Link } from 'react-router-dom';
import Brand from '../components/Brand';
import { buttonClass } from '../components/ui/Button';

const NotFound = () => (
  <div className="flex min-h-screen flex-col bg-prune-100 px-5 py-4 sm:px-10 sm:py-7">
    <header><Brand /></header>
    <main className="flex flex-1 flex-col items-center justify-center pb-24 text-center">
      <h1 className="titre text-5xl sm:text-7xl">Page introuvable</h1>
      <p className="mt-5 text-lg text-prune-500">La route s'arrête ici.</p>
      <Link to="/" className={buttonClass('default', 'mt-8')}>Retour à l'accueil</Link>
    </main>
  </div>
);

export default NotFound;
