import React from 'react';
import AccountMenu from './AccountMenu';
import Brand from './Brand';
import OptionalChatbot from './OptionalChatbot';

// Cadre commun aux deux tableaux de bord : l'essentiel en haut, le détail sur la feuille blanche du dessous.
// menu : entrées ajoutées au menu du compte, [{ label, Icon, onClick }].
const DashboardLayout = ({ user, onLogout, menu, summary, isBusy, children }) => (
  <div className="flex min-h-screen flex-col bg-prune-100">
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
      <Brand />
      <AccountMenu user={user} onLogout={onLogout} items={menu} />
    </header>

    <main className="flex flex-1 flex-col" aria-busy={isBusy}>
      {summary}
      <div className="mt-8 flex-1 rounded-t-[2.5rem] bg-white">
        <div className="mx-auto max-w-4xl px-5 pb-10 pt-8 sm:px-8 sm:pt-12">{children}</div>
      </div>
    </main>

    <OptionalChatbot />
  </div>
);

export default DashboardLayout;
