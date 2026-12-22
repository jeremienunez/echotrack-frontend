import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Brand from '../components/Brand';
import EmissionsCalculator from '../components/EmissionsCalculator';
import OptionalChatbot from '../components/OptionalChatbot';
import TermsModal from '../components/TermsModal';
import { buttonClass } from '../components/ui/Button';
import userDashboard from '../assets/captures/tableau-utilisateur.webp';
import userDashboardMobile from '../assets/captures/tableau-utilisateur-mobile.webp';
import companyDashboard from '../assets/captures/tableau-entreprise.webp';

const STEPS = [
  {
    title: 'Saisissez le trajet',
    text: 'Départ, arrivée, distance, durée et mode de transport.',
  },
  {
    title: 'Lisez son CO₂',
    text: 'L\'estimation s\'affiche avant même d\'enregistrer.',
  },
  {
    title: 'Suivez les mois',
    text: 'Chaque trajet alimente vos totaux et le graphique des six derniers mois.',
  },
];

const Header = () => (
  <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
      <Brand />
      <nav aria-label="Navigation principale" className="flex items-center gap-1 text-sm font-medium sm:gap-6">
        <a href="#tableaux-de-bord" className="hidden text-gray-600 hover:text-gray-900 md:block">Tableaux de bord</a>
        <a href="#calcul" className="hidden text-gray-600 hover:text-gray-900 md:block">Calcul du CO₂</a>
        <Link to="/connexion" className={buttonClass('secondary', 'py-2')}>Connexion</Link>
      </nav>
    </div>
  </header>
);

const Hero = () => (
  <section className="overflow-hidden bg-brand-50">
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
      <h1 className="max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
        Suivez les trajets de votre flotte et leur CO₂
      </h1>
      <p className="mt-5 max-w-xl text-lg text-gray-700">
        Chacun enregistre ses déplacements. EchoTrack estime les émissions et montre comment elles évoluent.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/inscription" className={buttonClass('default', 'px-6 py-3 text-base')}>Créer un compte</Link>
        <a href="#calcul" className={buttonClass('secondary', 'px-6 py-3 text-base')}>Essayer le calcul</a>
      </div>
      <img
        src={userDashboard}
        width="1280"
        height="748"
        alt="Tableau de bord utilisateur : chiffres du mois, émissions par mois, derniers trajets et véhicules"
        className="mt-12 aspect-[1280/748] h-auto w-full rounded-t-2xl object-cover object-top border border-b-0 border-gray-200 shadow-xl sm:mt-16"
      />
    </div>
  </section>
);

const Steps = () => (
  <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
    <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Du trajet au bilan, en trois étapes</h2>
    <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
      {STEPS.map(({ title, text }, index) => (
        <li key={title} className="border-t-2 border-brand-700 pt-5">
          <h3 className="text-lg font-semibold">
            <span className="mr-2 text-brand-700">{index + 1}</span>
            {title}
          </h3>
          <p className="mt-2 text-gray-600">{text}</p>
        </li>
      ))}
    </ol>
  </section>
);

const Dashboards = () => (
  <section id="tableaux-de-bord" className="scroll-mt-16 border-t border-gray-200 bg-gray-50">
    <div className="mx-auto max-w-6xl space-y-20 px-4 py-16 sm:px-6 sm:py-24">
      <div className="grid items-center gap-10 lg:grid-cols-5 lg:gap-14">
        <div className="lg:col-span-2">
          <h2 className="text-3xl font-bold tracking-tight">Toute l'entreprise sur un écran</h2>
          <p className="mt-4 text-gray-600">
            L'administrateur voit les comptes, les véhicules, les kilomètres et les émissions de tout le monde.
            Le classement montre où agir en premier.
          </p>
        </div>
        <img
          src={companyDashboard}
          width="1280"
          height="848"
          loading="lazy"
          alt="Tableau de bord entreprise : totaux, émissions par mois et utilisateurs qui émettent le plus"
          className="h-auto w-full rounded-2xl border border-gray-200 shadow-lg lg:col-span-3"
        />
      </div>

      <div className="grid items-center gap-10 lg:grid-cols-5 lg:gap-14">
        <div className="order-first lg:order-last lg:col-span-2">
          <h2 className="text-3xl font-bold tracking-tight">Un trajet noté depuis le téléphone</h2>
          <p className="mt-4 text-gray-600">
            Le tableau de bord s'adapte au mobile : ajoutez un trajet en arrivant, gérez vos véhicules,
            ouvrez un itinéraire dans Google Maps.
          </p>
        </div>
        <div className="flex justify-center rounded-2xl bg-brand-100 px-6 pt-10 lg:col-span-3">
          <img
            src={userDashboardMobile}
            width="390"
            height="640"
            loading="lazy"
            alt="Tableau de bord utilisateur sur un téléphone"
            className="h-auto w-full max-w-[280px] rounded-t-3xl border-4 border-b-0 border-gray-900"
          />
        </div>
      </div>

      <p className="text-sm text-gray-500">Captures de l'application, avec des données de démonstration.</p>
    </div>
  </section>
);

const Calculation = () => (
  <section id="calcul" className="scroll-mt-16 bg-brand-900 text-white">
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-16">
      <div>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Un calcul que vous pouvez refaire</h2>
        <p className="mt-4 text-lg text-brand-100">
          La distance, multipliée par un facteur fixe selon le mode de transport. Déplacez le curseur pour comparer.
        </p>
        <p className="mt-4 text-brand-200">
          Par exemple, la voiture compte pour 0,185 kg de CO₂ par kilomètre. Ce sont des estimations,
          pas des mesures.
        </p>
      </div>
      <EmissionsCalculator />
    </div>
  </section>
);

const FinalCall = () => (
  <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
    <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
      <h2 className="max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">Commencez par votre prochain trajet</h2>
      <Link to="/inscription" className={buttonClass('default', 'px-6 py-3 text-base')}>S'inscrire</Link>
    </div>
  </section>
);

const Footer = ({ onOpenTerms }) => (
  <footer className="border-t border-gray-200">
    <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 text-sm sm:px-6 md:flex-row md:items-center md:justify-between">
      <Brand />
      <div className="flex flex-wrap gap-x-6 gap-y-3 text-gray-600">
        <button type="button" className="hover:text-gray-900 hover:underline" onClick={() => onOpenTerms('introduction')}>
          Conditions d'utilisation
        </button>
        <button
          type="button"
          className="hover:text-gray-900 hover:underline"
          onClick={() => onOpenTerms('donnees-personnelles')}
        >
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
      <Header />
      <main>
        <Hero />
        <Steps />
        <Dashboards />
        <Calculation />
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
