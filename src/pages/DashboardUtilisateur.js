// src/pages/DashboardUtilisateur.js

import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { AlertCircle, Car } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import MonthSummary from '../components/MonthSummary';
import TripComposer from '../components/TripComposer';
import TripList from '../components/TripList';
import { AddTripModal } from '../components/Modals/AddTripModal';
import { VehiclesModal } from '../components/Modals/VehiclesModal';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Button } from '../components/ui/Button';
import { logout, selectUser } from '../slices/authSlice';
import {
  addJourney, addVehicle, fetchUserData, removeJourney, removeVehicle,
  selectUserData, selectUserError, selectUserLoading
} from '../slices/userSlice';
import { emissionsByMonth, ofMonth, sortByMostRecent } from '../utils/journeys';

const MONTHS = 6;

const toMonths = (journeys) => emissionsByMonth(journeys, new Date(), MONTHS).map((month) => ({
  ...month, layers: month.journeys.map(({ emissionsCo2 }) => emissionsCo2).filter((kg) => kg > 0),
}));

const EMPTY_MONTHS = toMonths([]);

const DashboardUtilisateur = () => {
  const dispatch = useDispatch();
  const sessionUser = useSelector(selectUser);
  const profile = useSelector(selectUserData);
  const loading = useSelector(selectUserLoading);
  const error = useSelector(selectUserError);
  const [entry, setEntry] = useState(null); // trajet en cours de saisie : { draft }
  const [showsVehicles, setShowsVehicles] = useState(false);
  const [selected, setSelected] = useState(MONTHS - 1);
  const [showsAll, setShowsAll] = useState(false);

  useEffect(() => {
    dispatch(fetchUserData());
  }, [dispatch]);

  const journeys = useMemo(() => sortByMostRecent(profile?.journeys ?? []), [profile]);
  const months = useMemo(() => (profile ? toMonths(journeys) : null), [profile, journeys]);
  const listed = showsAll ? journeys : months?.[selected].journeys ?? [];
  const month = (months ?? EMPTY_MONTHS)[selected].name;

  const selectMonth = (index) => {
    setSelected(index);
    setShowsAll(false);
  };

  let message = 'Chargement de vos trajets...';
  if (profile) message = journeys.length === 0 ? 'Aucun trajet pour le moment. Écrivez le premier ci-dessous.' : `Aucun trajet en ${month}.`;
  else if (error) message = 'Trajets indisponibles.';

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
        user={profile ?? sessionUser}
        onLogout={() => dispatch(logout())}
        menu={profile ? [{ label: 'Mes véhicules', Icon: Car, onClick: () => setShowsVehicles(true) }] : []}
        isBusy={loading}
        summary={(
          <MonthSummary
            title="Mes trajets"
            months={months}
            emptyMonths={EMPTY_MONTHS}
            selected={selected}
            onSelect={selectMonth}
            caption={profile ? undefined : message}
          />
        )}
      >
        {error && (
          <Alert variant="destructive" className="mb-6 flex-wrap !bg-prune-50">
            <AlertCircle className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
            <Button onClick={() => dispatch(fetchUserData())}>Réessayer</Button>
          </Alert>
        )}

        {profile && (
          <>
            <div className="mb-2 flex min-h-12 flex-wrap items-center justify-between gap-x-6">
              <h2 className="titre text-[1.35rem] sm:text-2xl">{showsAll ? 'Tous les trajets' : `Trajets ${ofMonth(month)}`}</h2>
              {journeys.length > 0 && (
                <Button type="button" variant="ghost" className="!px-0" onClick={() => setShowsAll(!showsAll)}>
                  {showsAll ? `Seulement ${month}` : 'Tout voir'}
                </Button>
              )}
            </div>
            {listed.length > 0
              ? <TripList journeys={listed} onDelete={handleDeleteTrip} />
              : <p className="py-8 text-lg text-prune-500">{message}</p>}
          </>
        )}

        <div className="sticky bottom-4 z-30 mx-auto mt-8 max-w-xl sm:bottom-6">
          <TripComposer onOpen={(draft) => setEntry({ draft })} disabled={!profile} />
        </div>
      </DashboardLayout>

      {entry && <AddTripModal draft={entry.draft} onClose={() => setEntry(null)} onAddTrip={handleAddTrip} />}
      <VehiclesModal
        isOpen={showsVehicles}
        onClose={() => setShowsVehicles(false)}
        vehicles={profile?.vehicles ?? []}
        onAdd={(vehicle) => dispatch(addVehicle(vehicle)).unwrap()}
        onRemove={(id) => dispatch(removeVehicle(id)).unwrap()}
      />
    </>
  );
};

export default DashboardUtilisateur;
