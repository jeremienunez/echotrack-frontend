import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Brand from '../components/Brand';
import JourneyStory from '../components/home/JourneyStory';
import LogoScene from '../components/home/LogoScene';
import OptionalChatbot from '../components/OptionalChatbot';
import TermsModal from '../components/TermsModal';
import { buttonClass } from '../components/ui/Button';

const Header = () => (
  <header className="absolute inset-x-0 top-0 z-40">
    <div className="mx-auto flex max-w-7xl items-center justify-between px-5 pt-4 sm:px-10 sm:pt-7">
      <Brand />
      <Link to="/connexion" className="inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline">Connexion</Link>
    </div>
  </header>
);

const FinalCall = () => (
  <section className="bg-white">
    <div className="mx-auto grid max-w-7xl items-center px-5 pb-24 sm:px-10 lg:grid-cols-2 lg:py-28">
      <LogoScene className="h-80 sm:h-[30rem]" />
      <div>
        <h2 className="titre text-[2.5rem] sm:text-6xl">Seul ou en équipe, tout au même endroit.</h2>
        <p className="mt-5 max-w-md text-lg text-prune-500">
          Chacun note ses trajets. L'entreprise voit le total, mois par mois.
        </p>
        <Link to="/inscription" className={buttonClass('default', 'mt-8 px-8')}>Créer un compte</Link>
      </div>
    </div>
  </section>
);

const Footer = ({ onOpenTerms }) => (
  <footer className="border-t border-prune-100 bg-white">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-6 text-prune-500 sm:px-10">
      <span>EchoTrack</span>
      <div className="flex flex-wrap gap-x-6">
        <button type="button" className="min-h-11 hover:text-prune-900" onClick={() => onOpenTerms('introduction')}>
          Conditions d'utilisation
        </button>
        <button type="button" className="min-h-11 hover:text-prune-900" onClick={() => onOpenTerms('donnees-personnelles')}>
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
        href="#essayer"
        className="sr-only z-50 rounded-full bg-prune-900 px-5 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Passer l'animation
      </a>
      <Header />
      <main>
        <JourneyStory />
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
