import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { DEMO_JOURNEYS } from '../../scene/demo';
import { drawJourney } from '../../scene/journey';
import SceneStill from '../../scene/SceneStill';
import { emissionsByMonth, formatNumber, ofMonth } from '../../utils/journeys';
import EmissionsCalculator from '../EmissionsCalculator';
import MonthChart from '../MonthChart';
import PhraseInput from '../PhraseInput';
import TripTrace from '../TripTrace';
import { buttonClass } from '../ui/Button';
import WhatIf from '../WhatIf';

const WRAP = 'mx-auto max-w-7xl px-5 sm:px-8';
const CARD = 'rounded-3xl bg-white p-5 text-prune-900 sm:p-7';

export const PhraseSection = () => (
  <section className="bg-citron-400">
    <div className={`${WRAP} grid items-center gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.2fr] lg:gap-16`}>
      <div>
        <h2 className="titre text-3xl sm:text-5xl">Une phrase suffit</h2>
        <p className="mt-5 max-w-md text-lg">
          Écrivez comme vous parlez. EchoTrack range le départ, l'arrivée, la distance, l'heure et le mode.
          La lecture se fait dans votre navigateur, sans IA.
        </p>
      </div>
      {/* Hauteur réservée : la page ne saute pas quand les étiquettes passent à la ligne. */}
      <div className="min-h-[14rem]">
        <PhraseInput id="demo-phrase" initialPhrase="Nice Lyon 470 km en train hier à 8h, 4h30" />
        <p className="mt-4 text-sm">Modifiez la phrase pour essayer. Rien n'est enregistré ici.</p>
      </div>
    </div>
  </section>
);

export const DashboardSection = () => {
  const [now] = useState(() => new Date());
  const [selected, setSelected] = useState(5);
  const months = emissionsByMonth(DEMO_JOURNEYS, now).map((month) => ({
    ...month, layers: month.journeys.map(({ emissionsCo2 }) => emissionsCo2), count: month.journeys.length,
  }));
  const { journeys } = months[selected];
  const month = new Date(now.getFullYear(), now.getMonth() - (months.length - 1 - selected), 1)
    .toLocaleDateString('fr-FR', { month: 'long' });
  const longest = Math.max(...journeys.map(({ distance }) => distance));

  return (
    <section id="tableaux-de-bord" className="scroll-mt-16 bg-prune-50">
      <div className={`${WRAP} py-20 sm:py-28`}>
        <div className="grid gap-5 lg:grid-cols-2 lg:gap-16">
          <h2 className="titre text-3xl sm:text-5xl">Un tableau de bord qui se touche</h2>
          <p className="max-w-lg self-end text-lg">
            Choisissez un mois : ses trajets s'affichent avec leur trace. Puis demandez « Et si ? » pour
            rejouer le mois autrement.
          </p>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          <div className={`${CARD} lg:col-span-2`}>
            <h3 className="titre text-xl">Émissions par mois</h3>
            <p className="mt-1 text-prune-500">kg de CO₂, un étage par trajet</p>
            <MonthChart data={months} selected={selected} onSelect={setSelected} className="h-80" />
          </div>
          <div className={`${CARD} flex flex-col`}>
            <h3 className="titre text-xl">Et si ?</h3>
            <p className="mb-5 mt-1 text-prune-500">Les trajets {ofMonth(month)}, dans un autre mode</p>
            <WhatIf key={month} journeys={journeys} period={`en ${month}`} />
          </div>
          <div className={`${CARD} lg:col-span-3`}>
            <h3 className="titre text-xl">Trajets {ofMonth(month)}</h3>
            <ul key={month} className="mt-3 divide-y divide-prune-100">
              {journeys.map((journey) => (
                <li
                  key={journey.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 py-3 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto]"
                >
                  <span className="font-semibold">
                    {journey.startLocation} → {journey.endLocation}
                    <span className="block text-sm font-normal text-prune-500">{formatNumber(journey.distance)} km</span>
                  </span>
                  <TripTrace journey={journey} longest={longest} className="order-last col-span-2 sm:order-none sm:col-span-1" />
                  <span className="whitespace-nowrap text-right font-semibold tabular-nums">{formatNumber(journey.emissionsCo2)} kg</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-5 text-sm text-prune-500">Données de démonstration, calculées avec les facteurs de l'application.</p>
      </div>
    </section>
  );
};

const FLEET = [
  { title: 'Qui émet le plus', text: 'Le classement montre la part de chacun dans le total, pour savoir où agir en premier.' },
  { title: 'Toute la flotte', text: 'Comptes, véhicules, kilomètres et CO₂ de tout le monde, mois par mois.' },
  { title: 'Un seul calcul', text: 'Les chiffres de l\'entreprise sont la somme des trajets, sans saisie en double.' },
];

export const FleetSection = () => (
  <section className="bg-prune-900 text-peche-200">
    <div className={`${WRAP} py-20 sm:py-28`}>
      <h2 className="titre max-w-3xl text-3xl sm:text-5xl">Côté entreprise, toutes les traces s'additionnent</h2>
      <ul className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
        {FLEET.map(({ title, text }) => (
          <li key={title}>
            <h3 className="titre text-xl text-citron-400">{title}</h3>
            <p className="mt-3">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export const CalculationSection = () => (
  <section id="calcul" className="scroll-mt-16 bg-peche-200">
    <div className={`${WRAP} py-20 sm:py-28`}>
      <div className="grid gap-5 lg:grid-cols-2 lg:gap-16">
        <h2 className="titre text-3xl sm:text-5xl">Un calcul que vous pouvez refaire</h2>
        <p className="max-w-lg self-end text-lg">
          La distance, multipliée par un facteur fixe selon le mode de transport. La voiture compte pour 0,185 kg
          de CO₂ par kilomètre. Ce sont des estimations, pas des mesures.
        </p>
      </div>
      <EmissionsCalculator />
    </div>
  </section>
);

const drawArrival = (ctx, size, font) => drawJourney(ctx, size, {
  travel: 1, mode: 'TRAIN', font, anchorY: size.width < 760 ? 0.78 : 0.62,
});

export const FinalCall = () => (
  <section className="relative overflow-hidden bg-prune-950 text-peche-200">
    <SceneStill draw={drawArrival} className="absolute inset-0 h-full w-full" />
    <div className={`${WRAP} sur-prune relative min-h-[40rem] py-20 sm:py-28`}>
      <h2 className="titre max-w-lg text-3xl sm:text-5xl">Commencez par votre prochain trajet</h2>
      <Link to="/inscription" className={buttonClass('accent', 'mt-8 px-7 py-3.5 text-base')}>S'inscrire</Link>
    </div>
  </section>
);
