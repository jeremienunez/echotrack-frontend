// src/pages/DashboardUtilisateur.js

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { AlertCircle, ArrowDown, ArrowUp, Car, Map, Plus } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import Headline from '../components/Headline';
import MonthChart from '../components/MonthChart';
import Panel from '../components/Panel';
import PhraseInput from '../components/PhraseInput';
import StatGrid from '../components/StatGrid';
import TripTrace from '../components/TripTrace';
import WhatIf from '../components/WhatIf';
import { AddTripModal } from '../components/Modals/AddTripModal';
import { FindRouteModal } from '../components/Modals/FindRouteModal';
import { TripOverviewModal } from '../components/Modals/TripOverviewModal';
import { VehiclesModal } from '../components/Modals/VehiclesModal';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Button } from '../components/ui/Button';
import { formatDate } from '../components/ui/utils';
import { drawLandscape } from '../scene/landscape';
import SceneStill from '../scene/SceneStill';
import { logout, selectUser } from '../slices/authSlice';
import {
  addJourney, addVehicle, fetchUserData, removeJourney, removeVehicle,
  selectUserData, selectUserError, selectUserLoading
} from '../slices/userSlice';
import {
  countThisMonth, emissionsByMonth, formatNumber, formatTotal, monthlyChange, ofMonth, sortByMostRecent, totalDistance,
  totalEmissions
} from '../utils/journeys';
import { getDisplayName } from '../utils/userDisplay';

const RECENT_TRIPS = 6;
const SHOWN_VEHICLES = 4;

const MODALS = { ADD_TRIP: 'add-trip', FIND_ROUTE: 'find-route', TRIPS: 'trips', VEHICLES: 'vehicles' };

const formatChange = (change) => (
  Math.round(change).toLocaleString('fr-FR', { signDisplay: 'exceptZero' })
);

const monthName = (offset = 0, now = new Date()) => (
  new Date(now.getFullYear(), now.getMonth() - offset, 1).toLocaleDateString('fr-FR', { month: 'long' })
);

const Change = ({ value }) => {
  if (value === null) return null;
  const isDown = value <= 0;
  const Icon = isDown ? ArrowDown : ArrowUp;
  return (
    <p className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold ${isDown ? 'bg-pin-300 text-prune-950' : 'bg-trace-300 text-prune-950'}`}>
      <Icon className="h-4 w-4" aria-hidden="true" />
      {formatChange(value)} % par rapport à {monthName(1)}
    </p>
  );
};

const TripList = ({ journeys, message, isLoading }) => {
  if (isLoading) {
    return (
      <>
        <p className="sr-only">{message}</p>
        <div className="space-y-4 py-3" aria-hidden="true">
          {[1, 2, 3, 4].map((row) => <span key={row} className="attente h-11" />)}
        </div>
      </>
    );
  }
  if (journeys.length === 0) return <p className="py-10 text-center text-prune-500">{message}</p>;

  const longest = Math.max(...journeys.map(({ distance }) => distance));
  return (
    <table className="w-full text-left">
      <thead className="sr-only">
        <tr>
          <th scope="col">Trajet</th>
          <th scope="col">Distance</th>
          <th scope="col">CO₂</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-prune-100">
        {journeys.map((journey) => (
          <tr key={journey.id}>
            <td className="py-3 pr-4 sm:w-[42%]">
              <p className="break-words font-semibold">{journey.startLocation} → {journey.endLocation}</p>
              <p className="text-sm text-prune-500">{formatDate(journey.startTime)}</p>
              <TripTrace journey={journey} longest={longest} className="mt-1 sm:hidden" />
            </td>
            <td className="hidden py-3 pr-6 sm:table-cell">
              <TripTrace journey={journey} longest={longest} />
              <span className="text-sm tabular-nums text-prune-500">{formatNumber(journey.distance)} km</span>
            </td>
            <td className="whitespace-nowrap py-3 text-right align-top font-semibold tabular-nums sm:align-middle">
              {formatNumber(journey.emissionsCo2)} kg
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const VehicleList = ({ vehicles }) => {
  if (!vehicles) return <p className="py-6 text-prune-500">—</p>;
  if (vehicles.length === 0) return <p className="py-6 text-prune-500">Aucun véhicule enregistré.</p>;

  return (
    <ul className="space-y-4">
      {vehicles.slice(0, SHOWN_VEHICLES).map((vehicle) => (
        <li key={vehicle.id} className="flex items-center gap-3">
          <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-citron-200">
            <Car className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="break-words font-semibold">{[vehicle.brand, vehicle.model].filter(Boolean).join(' ')}</p>
            <p className="text-sm text-prune-500">{[vehicle.year, vehicle.licensePlate].filter(Boolean).join(' · ')}</p>
          </div>
        </li>
      ))}
      {vehicles.length > SHOWN_VEHICLES && (
        <li className="text-prune-500">et {vehicles.length - SHOWN_VEHICLES} de plus</li>
      )}
    </ul>
  );
};

const DashboardUtilisateur = () => {
  const dispatch = useDispatch();
  const sessionUser = useSelector(selectUser);
  const profile = useSelector(selectUserData);
  const loading = useSelector(selectUserLoading);
  const error = useSelector(selectUserError);
  const [openModal, setOpenModal] = useState(null);
  const [draft, setDraft] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);

  const closeModal = () => {
    setOpenModal(null);
    setDraft(null);
  };

  useEffect(() => {
    dispatch(fetchUserData());
  }, [dispatch]);

  const user = profile ?? sessionUser;
  const journeys = useMemo(() => sortByMostRecent(profile?.journeys ?? []), [profile]);
  const months = useMemo(() => emissionsByMonth(journeys).map((month) => ({
    ...month,
    layers: month.journeys.map(({ emissionsCo2 }) => emissionsCo2),
    count: month.journeys.length,
  })), [journeys]);
  const current = months.at(-1);
  const change = monthlyChange(journeys);
  const isLoading = !profile && !error;

  // Sans mois choisi : les derniers trajets, et le mois en cours pour « Et si ? ».
  const chosen = selectedMonth === null ? null : months[selectedMonth];
  const chosenOffset = selectedMonth === null ? 0 : months.length - 1 - selectedMonth;
  const listed = chosen ? chosen.journeys : journeys.slice(0, RECENT_TRIPS);

  const drawMonth = useCallback(
    (ctx, size) => drawLandscape(ctx, size, { trips: current.journeys }),
    [current]
  );

  // Tant que les données ne sont pas là, on n'affiche pas de zéro trompeur.
  const statistics = profile
    ? [
      { label: 'Trajets ce mois', value: countThisMonth(journeys), hint: `${journeys.length} au total` },
      { label: 'Émissions totales', value: formatTotal(totalEmissions(journeys)), unit: 'kg', hint: 'CO₂ estimé' },
      { label: 'Kilomètres ce mois', value: formatNumber(Math.round(totalDistance(current.journeys))), unit: 'km' },
      { label: 'Mes véhicules', value: profile.vehicles.length },
    ]
    : ['Trajets ce mois', 'Émissions totales', 'Kilomètres ce mois', 'Mes véhicules']
      .map((label) => ({ label, value: '—' }));

  let emptyMessage = 'Chargement de vos trajets...';
  if (chosen) emptyMessage = `Aucun trajet en ${monthName(chosenOffset)}.`;
  else if (profile) emptyMessage = 'Aucun trajet pour le moment. Ajoutez votre premier trajet.';
  else if (error) emptyMessage = 'Trajets indisponibles.';

  const handlePhrase = (trip) => {
    setDraft(trip);
    setOpenModal(MODALS.ADD_TRIP);
  };

  const handleAddTrip = async (journey) => {
    await dispatch(addJourney(journey)).unwrap();
    toast.success('Trajet enregistré.');
  };

  const handleDeleteTrip = async (id) => {
    try {
      await dispatch(removeJourney(id)).unwrap();
      toast.success('Trajet supprimé.');
    } catch (reason) {
      toast.error(reason);
    }
  };

  return (
    <>
      <DashboardLayout
        user={user}
        onLogout={() => dispatch(logout())}
        title={`Bonjour ${user?.firstName || getDisplayName(user)}`}
        summary={(
          <Headline
            value={profile ? formatTotal(current.emissions) : null}
            caption={error && !profile ? 'Chiffres indisponibles.' : `de CO₂ en ${monthName()}`}
            isLoading={isLoading}
          >
            {profile && <Change value={change} />}
          </Headline>
        )}
        isBusy={loading}
        actions={(
          <>
            <Button type="button" variant="accent" onClick={() => setOpenModal(MODALS.ADD_TRIP)}>
              <Plus className="h-5 w-5" aria-hidden="true" />
              Ajouter un trajet
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpenModal(MODALS.FIND_ROUTE)}>
              <Map className="h-5 w-5" aria-hidden="true" />
              Trouver un itinéraire
            </Button>
          </>
        )}
        illustration={(
          <SceneStill draw={drawMonth} className="h-60 w-full sm:h-72 lg:h-full lg:min-h-[21rem]" />
        )}
      >
        {error && (
          <Alert variant="destructive" className="mb-5 flex-wrap">
            <AlertCircle className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
            <Button variant="secondary" className="sm:ml-auto" onClick={() => dispatch(fetchUserData())}>
              Réessayer
            </Button>
          </Alert>
        )}

        <div className="mb-5 rounded-3xl bg-citron-400 p-5 sm:p-7">
          <PhraseInput id="trip-phrase" onSubmit={handlePhrase} />
        </div>

        <StatGrid stats={statistics} isLoading={isLoading} />

        <div className="mb-5 grid gap-5 lg:grid-cols-3">
          <Panel
            title="Émissions par mois"
            description="kg de CO₂, un étage par trajet"
            className="lg:col-span-2"
            action={chosen && (
              <Button type="button" variant="ghost" className="-my-2 -mr-4" onClick={() => setSelectedMonth(null)}>
                Tous les mois
              </Button>
            )}
          >
            <MonthChart
              data={months}
              selected={selectedMonth}
              onSelect={(index) => setSelectedMonth(index === selectedMonth ? null : index)}
            />
          </Panel>

          <Panel title="Et si ?" description={`Vos trajets ${ofMonth(monthName(chosenOffset))}, dans un autre mode`}>
            {profile
              ? (
                <WhatIf
                  key={chosenOffset}
                  journeys={(chosen ?? current).journeys}
                  period={`en ${monthName(chosenOffset)}`}
                />
              )
              : <p className="py-6 text-prune-500">—</p>}
          </Panel>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-3">
          <Panel
            title={chosen ? `Trajets ${ofMonth(monthName(chosenOffset))}` : 'Derniers trajets'}
            className="lg:col-span-2"
            action={journeys.length > 0 && (
              <Button type="button" variant="ghost" className="-my-2 -mr-4" onClick={() => setOpenModal(MODALS.TRIPS)}>
                Voir tous les trajets
              </Button>
            )}
          >
            <TripList journeys={listed} message={emptyMessage} isLoading={isLoading} />
          </Panel>

          <Panel title="Véhicules">
            <VehicleList vehicles={profile?.vehicles} />
            <Button
              type="button"
              variant="secondary"
              className="mt-6 w-full"
              disabled={!profile}
              onClick={() => setOpenModal(MODALS.VEHICLES)}
            >
              Gérer mes véhicules
            </Button>
          </Panel>
        </div>
      </DashboardLayout>

      {openModal === MODALS.ADD_TRIP && (
        <AddTripModal isOpen draft={draft} onClose={closeModal} onAddTrip={handleAddTrip} />
      )}
      <FindRouteModal isOpen={openModal === MODALS.FIND_ROUTE} onClose={closeModal} />
      <TripOverviewModal
        isOpen={openModal === MODALS.TRIPS}
        onClose={closeModal}
        trips={journeys}
        onDeleteTrip={handleDeleteTrip}
      />
      <VehiclesModal
        isOpen={openModal === MODALS.VEHICLES}
        onClose={closeModal}
        vehicles={profile?.vehicles ?? []}
        onAdd={(vehicle) => dispatch(addVehicle(vehicle)).unwrap()}
        onRemove={(id) => dispatch(removeVehicle(id)).unwrap()}
      />
    </>
  );
};

export default DashboardUtilisateur;
