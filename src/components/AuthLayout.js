import React from 'react';
import { ErrorMessage, Field } from 'formik';
import Brand from './Brand';
import OptionalChatbot from './OptionalChatbot';
import { fieldClass } from './ui/input';

export const AuthField = ({ label, name, ...props }) => (
  <div>
    <label htmlFor={name} className="mb-1.5 block text-sm font-medium">{label}</label>
    <Field id={name} name={name} className={fieldClass} {...props} />
    <ErrorMessage name={name} component="p" className="mt-1.5 text-sm text-red-700" />
  </div>
);

// Cadre commun à la connexion et à l'inscription.
const AuthLayout = ({ title, description, footer, children }) => (
  <div className="flex min-h-screen flex-col bg-gray-50">
    <header className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6">
      <Brand />
    </header>
    <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:pt-14">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mb-6 mt-1 text-gray-600">{description}</p>
          {children}
        </div>
        <p className="mt-6 text-center text-sm text-gray-600">{footer}</p>
      </div>
    </main>
    <OptionalChatbot />
  </div>
);

export default AuthLayout;
