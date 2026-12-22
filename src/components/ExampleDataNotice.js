import React from 'react';
import { Info } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';

// À afficher au-dessus de tout chiffre qui ne vient pas de l'API.
const ExampleDataNotice = ({ children = 'Aperçu avec des données d\'exemple.' }) => (
  <Alert className="mb-6">
    <Info className="h-5 w-5 flex-shrink-0 text-gray-500" />
    <AlertDescription>{children}</AlertDescription>
  </Alert>
);

export default ExampleDataNotice;
