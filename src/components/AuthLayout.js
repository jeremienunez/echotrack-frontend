import React, { useCallback } from 'react';
import { ErrorMessage, Field } from 'formik';
import { drawJourney } from '../scene/journey';
import SceneStill from '../scene/SceneStill';
import Brand from './Brand';
import OptionalChatbot from './OptionalChatbot';
import { fieldClass } from './ui/input';

export const AuthField = ({ label, name, ...props }) => (
  <div>
    <label htmlFor={name} className="mb-1.5 block font-semibold">{label}</label>
    <Field id={name} name={name} className={fieldClass} {...props} />
    <ErrorMessage name={name} component="p" className="mt-1.5 text-sm font-semibold text-trace-700" />
  </div>
);

// Cadre commun à la connexion et à l'inscription. light : endroit de la route montré à côté (0 à 1).
const AuthLayout = ({ title, description, footer, light, children }) => {
  const draw = useCallback(
    (ctx, size, font) => drawJourney(ctx, size, { travel: light, mode: 'DRIVING', font, anchorX: 0.5, anchorY: 0.56 }),
    [light]
  );

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">
      <div className="flex min-h-screen flex-col px-5 py-5 sm:px-10">
        <header><Brand /></header>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <h1 className="titre text-4xl">{title}</h1>
            <p className="mb-8 mt-3 text-lg text-prune-500">{description}</p>
            {children}
            <p className="mt-8 text-prune-500">{footer}</p>
          </div>
        </main>
      </div>
      <div className="sticky top-0 hidden h-screen lg:block">
        <SceneStill draw={draw} className="h-full w-full" />
      </div>
      <OptionalChatbot />
    </div>
  );
};

export default AuthLayout;
