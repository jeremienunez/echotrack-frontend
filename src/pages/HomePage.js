import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Brand from '../components/Brand';
import {
  CalculationSection, DashboardSection, FinalCall, FleetSection, PhraseSection
} from '../components/home/HomeSections';
import JourneyStory from '../components/home/JourneyStory';
import OptionalChatbot from '../components/OptionalChatbot';
import TermsModal from '../components/TermsModal';
import { buttonClass } from '../components/ui/Button';

const Header = () => (
  <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6">
    <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 rounded-2xl bg-white pl-4 pr-1.5 shadow-lg shadow-prune-950/10">
      <Brand />
      <nav aria-label="Navigation principale" className="flex items-center gap-1 font-medium sm:gap-6">
        <a href="#tableaux-de-bord" className="hidden whitespace-nowrap hover:underline md:block">Tableaux de bord</a>
        <a href="#calcul" className="hidden whitespace-nowrap hover:underline md:block">Calcul du CO₂</a>
        <Link to="/connexion" className={buttonClass('default', 'min-h-11')}>Connexion</Link>
      </nav>
    </div>
  </header>
);

const Footer = ({ onOpenTerms }) => (
  <footer className="sur-prune bg-prune-950 text-peche-200">
    <div className="mx-auto flex max-w-7xl flex-col gap-5 border-t border-white/15 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between">
      <Brand inverted />
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <button type="button" className="min-h-11 hover:underline" onClick={() => onOpenTerms('introduction')}>
          Conditions d'utilisation
        </button>
        <button type="button" className="min-h-11 hover:underline" onClick={() => onOpenTerms('donnees-personnelles')}>
          Politique de confidentialité
        </button>
      </div>
    </div>
  </footer>
);

const HomePage = () => {
  const [termsSection, setTermsSection] = useState(null);

  return (
    <>
      <a
        href="#tableaux-de-bord"
        className="sr-only z-50 rounded-lg bg-citron-400 px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Passer l'animation
      </a>
      <Header />
      <main>
        <JourneyStory />
        <DashboardSection />
        <PhraseSection />
        <FleetSection />
        <CalculationSection />
        <FinalCall />
      </main>
      <Footer onOpenTerms={setTermsSection} />
      <TermsModal
        isOpen={termsSection !== null}
        onClose={() => setTermsSection(null)}
        section={termsSection ?? undefined}
      />
      <OptionalChatbot />
    </>
  );
};

export default HomePage;
