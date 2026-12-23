import React from 'react';
import { ErrorMessage, Field } from 'formik';
import Brand from './Brand';
import LogoScene from './home/LogoScene';
import OptionalChatbot from './OptionalChatbot';
import { fieldClass } from './ui/input';

export const AuthField = ({ label, name, ...props }) => (
  <div>
    <label htmlFor={name} className="mb-2 block">{label}</label>
    <Field id={name} name={name} className={fieldClass} {...props} />
    <ErrorMessage name={name} component="p" className="mt-2 text-sm font-semibold text-trace-700" />
  </div>
);

// Cadre commun à la connexion et à l'inscription.
const AuthLayout = ({ title, footer, children }) => (
  <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">
    <div className="flex min-h-screen flex-col px-5 py-4 sm:px-10 sm:py-7">
      <header><Brand /></header>
      <main className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-sm">
          <h1 className="titre mb-8 text-4xl sm:text-5xl">{title}</h1>
          {children}
          <p className="mt-8 text-prune-500">{footer}</p>
        </div>
      </main>
    </div>
    <div className="sticky top-0 hidden h-screen bg-prune-100 lg:block">
      <LogoScene className="h-full w-full" />
    </div>
    <OptionalChatbot />
  </div>
);

export default AuthLayout;
