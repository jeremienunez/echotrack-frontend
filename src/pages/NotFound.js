import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

const NotFound = () => (
  <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center text-center px-4">
    <Leaf className="w-12 h-12 text-green-600 mb-6" />
    <h1 className="text-3xl font-bold text-gray-900 mb-4">Page introuvable</h1>
    <p className="text-gray-600 mb-8">Cette adresse n'existe pas ou n'existe plus.</p>
    <Link
      to="/"
      className="px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors"
    >
      Retour à l'accueil
    </Link>
  </main>
);

export default NotFound;
