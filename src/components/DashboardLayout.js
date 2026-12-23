import React from 'react';
import AccountMenu from './AccountMenu';
import Brand from './Brand';
import OptionalChatbot from './OptionalChatbot';

// Cadre commun aux deux tableaux de bord : barre du haut, titre, actions, contenu.
const DashboardLayout = ({ user, onLogout, title, description, actions, isBusy, children }) => (
  <div className="min-h-screen bg-gray-50">
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Brand />
        <AccountMenu user={user} onLogout={onLogout} />
      </div>
    </header>

    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10" aria-busy={isBusy}>
      <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 text-gray-600">{description}</p>
        </div>
        {actions && <div className="flex flex-col-reverse gap-3 sm:flex-row">{actions}</div>}
      </div>
      {children}
    </main>

    <OptionalChatbot />
  </div>
);

export default DashboardLayout;
