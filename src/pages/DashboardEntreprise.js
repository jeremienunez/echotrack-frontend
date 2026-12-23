// src/pages/DashboardEntreprise.js
import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertCircle, Search } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import MonthSummary from '../components/MonthSummary';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/input';
import { fetchStats, fetchUsers, selectAdminStats, selectAdminUsers } from '../slices/adminSlice';
import { logout, selectUser } from '../slices/authSlice';
import { emissionsByMonth, formatMonth, formatMonthName, formatNumber, formatTotal, totalEmissions } from '../utils/journeys';
import { getDisplayName } from '../utils/userDisplay';

const ROLE_LABELS = {
  ADMIN: 'Admin',
  BUSINESS_ADMIN: 'Admin entreprise',
  USER: 'Utilisateur',
};

const plural = (count, word) => `${formatNumber(count)} ${word}${count > 1 ? 's' : ''}`;

const toMonthDate = (month) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber - 1, 1);
};

const EMPTY_MONTHS = emissionsByMonth([]).map((month) => ({ ...month, trips: [] }));

// Le dernier mois renvoyé par l'API est le mois en cours.
const toMonths = (stats) => stats.monthly.map(({ month, emissionsCo2 }) => ({
  month: formatMonth(toMonthDate(month)),
  name: formatMonthName(toMonthDate(month)),
  emissions: emissionsCo2,
  // L'API ne donne que le total du mois : une seule colline, sans date.
  trips: emissionsCo2 > 0 ? [{ place: 0.5, kilos: emissionsCo2, spread: 0.5 }] : [],
}));

const Totals = ({ stats: { users, vehicles, journeys } }) => (
  <p className="mb-12 text-lg text-prune-500">
    Depuis le début : {plural(users.active, 'compte')} actifs sur {formatNumber(users.total)}, {plural(vehicles, 'véhicule')}
    , {plural(journeys.total, 'trajet')}, {formatNumber(Math.round(journeys.distance))} km
    et <strong className="font-semibold text-prune-900">{formatTotal(journeys.emissionsCo2)} kg de CO₂</strong>.
  </p>
);

const TopUsers = ({ stats }) => {
  if (stats.topUsers.length === 0) return <p className="py-6 text-prune-500">Aucune émission enregistrée.</p>;

  const highest = stats.topUsers[0].emissionsCo2;
  return (
    <ol className="mt-4 space-y-6">
      {stats.topUsers.map((user, index) => (
        <li key={user.id}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 break-words text-lg font-semibold">{getDisplayName(user)}</span>
            <span className="chiffre whitespace-nowrap text-xl">{formatTotal(user.emissionsCo2)} kg</span>
          </div>
          <div
            className="deroule mt-2 h-3 rounded-full bg-trace-500"
            style={{ width: `${(user.emissionsCo2 / highest) * 100}%`, animationDelay: `${index * 70}ms` }}
          />
        </li>
      ))}
    </ol>
  );
};

const UsersTable = ({ users }) => (
  <table className="w-full text-left">
    <thead className="sr-only">
      <tr>
        <th scope="col">Compte</th>
        <th scope="col">CO₂</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-prune-100">
      {users.map((user) => (
        <tr key={user.id} className={user.isActive ? '' : 'text-prune-500'}>
          <td className="py-4 pr-4">
            <p className="break-words text-lg font-semibold">{getDisplayName(user)}</p>
            <p className="break-all text-prune-500">{user.email}</p>
            <p className="text-prune-500">
              <span>{ROLE_LABELS[user.role] ?? user.role}</span>
              {!user.isActive && <>, <span>inactif</span></>}
            </p>
          </td>
          <td className="chiffre whitespace-nowrap py-4 text-right align-top text-xl">
            {formatTotal(totalEmissions(user.journeys ?? []))} kg
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

const DashboardEntreprise = () => {
  const dispatch = useDispatch();
  const sessionUser = useSelector(selectUser);
  const { stats, loading: statsLoading, error: statsError } = useSelector(selectAdminStats);
  const { users, total, page, totalPages, loading, error } = useSelector(selectAdminUsers);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null); // null : le mois en cours

  useEffect(() => {
    dispatch(fetchStats());
    dispatch(fetchUsers(1));
  }, [dispatch]);

  const retry = () => {
    if (statsError) dispatch(fetchStats());
    if (error) dispatch(fetchUsers(page));
  };

  const needle = search.trim().toLowerCase();
  const shownUsers = (users ?? []).filter((user) => (
    `${getDisplayName(user)} ${user.email}`.toLowerCase().includes(needle)
  ));

  const months = useMemo(() => (stats?.monthly.length ? toMonths(stats) : null), [stats]);
  const chosen = selected ?? (months ?? EMPTY_MONTHS).length - 1;

  let summaryCaption = 'Chargement des chiffres...';
  if (months) summaryCaption = undefined;
  else if (stats) summaryCaption = 'Aucun trajet pour le moment.';
  else if (statsError) summaryCaption = 'Chiffres indisponibles.';

  let emptyMessage = 'Chargement des utilisateurs...';
  if (users) emptyMessage = 'Aucun utilisateur trouvé.';
  else if (error) emptyMessage = 'Utilisateurs indisponibles.';

  return (
    <DashboardLayout
      user={sessionUser}
      onLogout={() => dispatch(logout())}
      isBusy={loading || statsLoading}
      summary={(
        <MonthSummary
          title="Tableau de bord entreprise"
          months={months}
          emptyMonths={EMPTY_MONTHS}
          selected={chosen}
          onSelect={setSelected}
          caption={summaryCaption}
        />
      )}
    >
      {(error || statsError) && (
        <Alert variant="destructive" className="mb-6 flex-wrap !bg-prune-50">
          <AlertCircle className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
          <AlertDescription>{error || `Chiffres indisponibles. ${statsError}`}</AlertDescription>
          <Button onClick={retry}>Réessayer</Button>
        </Alert>
      )}

      {stats && (
        <>
          <Totals stats={stats} />
          <section className="mb-16">
            <h2 className="titre text-2xl">Qui émet le plus</h2>
            <TopUsers stats={stats} />
          </section>
        </>
      )}

      <section>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
          <h2 className="titre text-2xl">Comptes</h2>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-prune-500" aria-hidden="true" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={totalPages > 1 ? 'Rechercher sur cette page' : 'Rechercher'}
              aria-label="Rechercher un utilisateur sur cette page"
              className="!pl-12"
            />
          </div>
        </div>

        {shownUsers.length > 0
          ? <UsersTable users={shownUsers} />
          : <p className="py-8 text-lg text-prune-500">{emptyMessage}</p>}

        {users && totalPages > 1 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-prune-500">{`${plural(total, 'utilisateur')}, page ${page} sur ${totalPages}`}</p>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" disabled={loading || page <= 1} onClick={() => dispatch(fetchUsers(page - 1))}>
                Précédent
              </Button>
              <Button type="button" variant="secondary" disabled={loading || page >= totalPages} onClick={() => dispatch(fetchUsers(page + 1))}>
                Suivant
              </Button>
            </div>
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};

export default DashboardEntreprise;
