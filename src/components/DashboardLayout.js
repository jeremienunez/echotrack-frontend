import React from 'react';
import AccountMenu from './AccountMenu';
import Brand from './Brand';
import OptionalChatbot from './OptionalChatbot';

// Cadre commun aux deux tableaux de bord : barre du haut, bandeau (titre, chiffre principal, actions, illustration), contenu.
const DashboardLayout = ({ user, onLogout, title, summary, actions, illustration, isBusy, children }) => (
  <div className="min-h-screen bg-prune-50">
    <header className="sticky top-0 z-40 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
        <Brand />
        <AccountMenu user={user} onLogout={onLogout} />
      </div>
    </header>

    <main className="mx-auto max-w-7xl px-4 pb-12 pt-4 sm:px-8 sm:pt-6" aria-busy={isBusy}>
      <div className="sur-prune relative mb-5 overflow-hidden rounded-3xl bg-prune-900 text-peche-200 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="relative z-10 p-6 sm:p-9">
          <h1 className="break-words text-xl font-semibold">{title}</h1>
          <div className="mt-6 min-h-[8.5rem]">{summary}</div>
          {actions && <div className="mt-6 flex flex-col gap-3 sm:flex-row">{actions}</div>}
        </div>
        {illustration}
      </div>
      {children}
    </main>

    <OptionalChatbot />
  </div>
);

export default DashboardLayout;
