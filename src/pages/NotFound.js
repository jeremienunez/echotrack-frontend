import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import { buttonClass } from '../components/ui/Button';

const NotFound = () => (
  <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center text-center px-4">
    <Leaf className="w-12 h-12 text-brand-700 mb-6" />
    <h1 className="text-3xl font-bold text-gray-900 mb-4">Page introuvable</h1>
    <p className="text-gray-600 mb-8">Cette adresse n'existe pas ou n'existe plus.</p>
    <Link
      to="/"
      className={buttonClass()}
    >
      Retour à l'accueil
    </Link>
  </main>
);

export default NotFound;
