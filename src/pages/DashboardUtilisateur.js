// src/pages/DashboardUtilisateur.js

import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { AlertCircle, Car, Map, Plus } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import EmissionsChart from '../components/EmissionsChart';
import Panel from '../components/Panel';
import StatGrid from '../components/StatGrid';
import { AddTripModal } from '../components/Modals/AddTripModal';
import { FindRouteModal } from '../components/Modals/FindRouteModal';
import { TripOverviewModal } from '../components/Modals/TripOverviewModal';
import { VehiclesModal } from '../components/Modals/VehiclesModal';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Button } from '../components/ui/Button';
import { formatDate } from '../components/ui/utils';
import { logout, selectUser } from '../slices/authSlice';
import {
  addJourney, addVehicle, fetchUserData, removeJourney, removeVehicle,
  selectUserData, selectUserError, selectUserLoading
} from '../slices/userSlice';
import {
  countThisMonth, emissionsByMonth, formatNumber, formatTotal, monthlyChange, sortByMostRecent, totalEmissions
} from '../utils/journeys';
import { getDisplayName } from '../utils/userDisplay';

const RECENT_TRIPS = 5;
const SHOWN_VEHICLES = 4;

const MODALS = { ADD_TRIP: 'add-trip', FIND_ROUTE: 'find-route', TRIPS: 'trips', VEHICLES: 'vehicles' };

const formatChange = (change) => (
  Math.round(change).toLocaleString('fr-FR', { signDisplay: 'exceptZero' })
);

const previousMonthName = (now = new Date()) => (
  new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleDateString('fr-FR', { month: 'long' })
);

const RecentTrips = ({ journeys, emptyMessage }) => {
  if (journeys.length === 0) {
    return <p className="py-10 text-center text-sm text-gray-500">{emptyMessage}</p>;
  }

  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b border-gray-200 text-gray-500">
        <tr>
          <th scope="col" className="pb-3 font-medium">Trajet</th>
          <th scope="col" className="hidden pb-3 text-right font-medium sm:table-cell">Distance</th>
          <th scope="col" className="pb-3 text-right font-medium">CO₂</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {journeys.slice(0, RECENT_TRIPS).map((journey) => (
          <tr key={journey.id}>
            <td className="py-3 pr-4">
              <p className="break-words font-medium">{journey.startLocation} → {journey.endLocation}</p>
              <p className="text-gray-500">{formatDate(journey.startTime)}</p>
            </td>
            <td className="hidden whitespace-nowrap py-3 text-right tabular-nums text-gray-600 sm:table-cell">
              {formatNumber(journey.distance)} km
            </td>
            <td className="whitespace-nowrap py-3 text-right font-semibold tabular-nums">
              {formatNumber(journey.emissionsCo2)} kg
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const VehicleList = ({ vehicles }) => {
  if (!vehicles) return <p className="py-6 text-sm text-gray-500">—</p>;
  if (vehicles.length === 0) return <p className="py-6 text-sm text-gray-500">Aucun véhicule enregistré.</p>;

  return (
    <ul className="space-y-3">
      {vehicles.slice(0, SHOWN_VEHICLES).map((vehicle) => (
        <li key={vehicle.id} className="flex items-center gap-3">
          <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
            <Car className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 text-sm">
            <p className="break-words font-medium">{[vehicle.brand, vehicle.model].filter(Boolean).join(' ')}</p>
            <p className="text-gray-500">{[vehicle.year, vehicle.licensePlate].filter(Boolean).join(' · ')}</p>
          </div>
        </li>
      ))}
      {vehicles.length > SHOWN_VEHICLES && (
        <li className="text-sm text-gray-500">et {vehicles.length - SHOWN_VEHICLES} de plus</li>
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
  const closeModal = () => setOpenModal(null);

  useEffect(() => {
    dispatch(fetchUserData());
  }, [dispatch]);

  const user = profile ?? sessionUser;
  const journeys = useMemo(() => sortByMostRecent(profile?.journeys ?? []), [profile]);
  const monthlyEmissions = useMemo(() => emissionsByMonth(journeys), [journeys]);
  const change = monthlyChange(journeys);

  // Tant que les données ne sont pas là, on n'affiche pas de zéro trompeur.
  const statistics = profile
    ? [
      { label: 'Trajets ce mois', value: countThisMonth(journeys), hint: `${journeys.length} au total` },
      { label: 'Émissions totales', value: formatTotal(totalEmissions(journeys)), unit: 'kg', hint: 'CO₂ estimé' },
      {
        label: 'Évolution sur un mois',
        value: change === null ? 'N/A' : formatChange(change),
        unit: change === null ? undefined : '%',
        hint: change === null ? 'Rien à comparer' : `par rapport à ${previousMonthName()}`,
      },
      { label: 'Mes véhicules', value: profile.vehicles.length },
    ]
    : ['Trajets ce mois', 'Émissions totales', 'Évolution sur un mois', 'Mes véhicules']
      .map((label) => ({ label, value: '—' }));

  let emptyMessage = 'Chargement de vos trajets...';
  if (profile) emptyMessage = 'Aucun trajet pour le moment. Ajoutez votre premier trajet.';
  else if (error) emptyMessage = 'Trajets indisponibles.';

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
        description="Vos trajets et leurs émissions de CO₂."
        isBusy={loading}
        actions={(
          <>
            <Button type="button" variant="secondary" onClick={() => setOpenModal(MODALS.FIND_ROUTE)}>
              <Map className="h-4 w-4" aria-hidden="true" />
              Trouver un itinéraire
            </Button>
            <Button type="button" onClick={() => setOpenModal(MODALS.ADD_TRIP)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Ajouter un trajet
            </Button>
          </>
        )}
      >
        {error && (
          <Alert variant="destructive" className="mb-6 flex-wrap">
            <AlertCircle className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
            <Button variant="secondary" className="ml-auto" onClick={() => dispatch(fetchUserData())}>
              Réessayer
            </Button>
          </Alert>
        )}

        <StatGrid stats={statistics} />

        <div className="mb-6 grid gap-6 lg:grid-cols-3">
          <Panel title="Émissions par mois" description="kg de CO₂, six derniers mois" className="lg:col-span-2">
            <EmissionsChart data={monthlyEmissions} />
          </Panel>

          <Panel title="Véhicules">
            <VehicleList vehicles={profile?.vehicles} />
            <Button
              type="button"
              variant="secondary"
              className="mt-5 w-full lg:mt-auto"
              disabled={!profile}
              onClick={() => setOpenModal(MODALS.VEHICLES)}
            >
              Gérer mes véhicules
            </Button>
          </Panel>
        </div>

        <Panel
          title="Derniers trajets"
          action={journeys.length > 0 && (
            <Button type="button" variant="ghost" className="-my-2 -mr-4" onClick={() => setOpenModal(MODALS.TRIPS)}>
              Voir tous les trajets
            </Button>
          )}
        >
          <RecentTrips journeys={journeys} emptyMessage={emptyMessage} />
        </Panel>
      </DashboardLayout>

      <AddTripModal isOpen={openModal === MODALS.ADD_TRIP} onClose={closeModal} onAddTrip={handleAddTrip} />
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
