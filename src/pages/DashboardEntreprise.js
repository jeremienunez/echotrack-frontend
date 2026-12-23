// src/pages/DashboardEntreprise.js
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertCircle, Search } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import EmissionsChart from '../components/EmissionsChart';
import Panel from '../components/Panel';
import StatGrid from '../components/StatGrid';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/input';
import { fetchStats, fetchUsers, selectAdminStats, selectAdminUsers } from '../slices/adminSlice';
import { logout, selectUser } from '../slices/authSlice';
import { emissionsByMonth, formatMonth, formatNumber, formatTotal, totalEmissions } from '../utils/journeys';
import { getDisplayName, getInitials } from '../utils/userDisplay';

const ROLE_LABELS = {
  ADMIN: 'Admin',
  BUSINESS_ADMIN: 'Admin entreprise',
  USER: 'Utilisateur',
};

const plural = (count, word) => `${formatNumber(count)} ${word}${count > 1 ? 's' : ''}`;

const toStatistics = (stats) => {
  if (!stats) return ['Utilisateurs', 'Véhicules', 'Trajets', 'Émissions totales'].map((label) => ({ label, value: '—' }));

  return [
    { label: 'Utilisateurs', value: formatNumber(stats.users.total), hint: plural(stats.users.active, 'actif') },
    { label: 'Véhicules', value: formatNumber(stats.vehicles) },
    {
      label: 'Trajets',
      value: formatNumber(stats.journeys.total),
      hint: `${formatNumber(Math.round(stats.journeys.distance))} km parcourus`,
    },
    {
      label: 'Émissions totales',
      value: formatTotal(stats.journeys.emissionsCo2),
      unit: 'kg',
      hint: 'CO₂ estimé',
    },
  ];
};

const toChart = (stats) => stats?.monthly.map(({ month, emissionsCo2 }) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return { month: formatMonth(new Date(year, monthNumber - 1, 1)), emissions: emissionsCo2 };
}) ?? emissionsByMonth([]);

const TopUsers = ({ stats }) => {
  if (!stats) return <p className="py-6 text-sm text-gray-500">—</p>;
  if (stats.topUsers.length === 0) return <p className="py-6 text-sm text-gray-500">Aucune émission enregistrée.</p>;

  const highest = stats.topUsers[0].emissionsCo2;
  return (
    <ol className="space-y-4 text-sm">
      {stats.topUsers.map((user) => (
        <li key={user.id}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 break-words font-medium">{getDisplayName(user)}</span>
            <span className="whitespace-nowrap font-semibold tabular-nums">{formatTotal(user.emissionsCo2)} kg</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-gray-100">
            <div
              className="h-2 rounded-full bg-brand-500"
              style={{ width: `${(user.emissionsCo2 / highest) * 100}%` }}
            />
          </div>
          <p className="mt-1 text-gray-500">{plural(user.journeys, 'trajet')}</p>
        </li>
      ))}
    </ol>
  );
};

const Status = ({ isActive }) => (
  <span className="inline-flex items-center gap-2 whitespace-nowrap">
    <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-brand-500' : 'bg-gray-300'}`} aria-hidden="true" />
    <span>{isActive ? 'Actif' : 'Inactif'}</span>
  </span>
);

const UsersTable = ({ users, emptyMessage }) => (
  <table className="w-full text-left text-sm">
    <thead className="border-b border-gray-200 text-gray-500">
      <tr>
        <th scope="col" className="pb-3 font-medium">Nom</th>
        <th scope="col" className="hidden pb-3 font-medium sm:table-cell">Rôle</th>
        <th scope="col" className="hidden pb-3 text-right font-medium md:table-cell">Trajets</th>
        <th scope="col" className="hidden pb-3 text-right font-medium md:table-cell">CO₂</th>
        <th scope="col" className="pb-3 pl-6 font-medium">Statut</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-gray-100">
      {users.map((user) => (
        <tr key={user.id}>
          <td className="py-3 pr-4">
            <div className="flex items-center gap-3">
              <span
                className="hidden h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-800 sm:grid"
                aria-hidden="true"
              >
                {getInitials(user)}
              </span>
              <div className="min-w-0">
                <p className="break-words font-medium">{getDisplayName(user)}</p>
                <p className="break-all text-gray-500">{user.email}</p>
              </div>
            </div>
          </td>
          <td className="hidden py-3 pr-4 text-gray-600 sm:table-cell">{ROLE_LABELS[user.role] ?? user.role}</td>
          <td className="hidden py-3 text-right tabular-nums text-gray-600 md:table-cell">{user.journeys?.length ?? 0}</td>
          <td className="hidden whitespace-nowrap py-3 text-right font-semibold tabular-nums md:table-cell">
            {formatTotal(totalEmissions(user.journeys ?? []))} kg
          </td>
          <td className="py-3 pl-6"><Status isActive={user.isActive} /></td>
        </tr>
      ))}
      {users.length === 0 && (
        <tr>
          <td colSpan="5" className="py-10 text-center text-gray-500">{emptyMessage}</td>
        </tr>
      )}
    </tbody>
  </table>
);

const DashboardEntreprise = () => {
  const dispatch = useDispatch();
  const sessionUser = useSelector(selectUser);
  const { stats, loading: statsLoading, error: statsError } = useSelector(selectAdminStats);
  const { users, total, page, totalPages, loading, error } = useSelector(selectAdminUsers);
  const [search, setSearch] = useState('');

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

  let emptyMessage = 'Chargement des utilisateurs...';
  if (users) emptyMessage = 'Aucun utilisateur trouvé.';
  else if (error) emptyMessage = 'Utilisateurs indisponibles.';

  return (
    <DashboardLayout
      user={sessionUser}
      onLogout={() => dispatch(logout())}
      title="Tableau de bord entreprise"
      description="Tous les comptes, leurs trajets et leurs émissions de CO₂."
      isBusy={loading || statsLoading}
    >
      {(error || statsError) && (
        <Alert variant="destructive" className="mb-6 flex-wrap">
          <AlertCircle className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
          <AlertDescription>{error || `Chiffres indisponibles. ${statsError}`}</AlertDescription>
          <Button variant="secondary" className="ml-auto" onClick={retry}>Réessayer</Button>
        </Alert>
      )}

      <StatGrid stats={toStatistics(stats)} />

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Émissions par mois" description="kg de CO₂, six derniers mois" className="lg:col-span-2">
          <EmissionsChart data={toChart(stats)} />
        </Panel>
        <Panel title="Plus fortes émissions" description="Total par utilisateur">
          <TopUsers stats={stats} />
        </Panel>
      </div>

      <Panel
        title="Comptes"
        action={(
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher sur cette page"
              aria-label="Rechercher un utilisateur sur cette page"
              className="pl-9"
            />
          </div>
        )}
      >
        <UsersTable users={shownUsers} emptyMessage={emptyMessage} />

        {users && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5">
            <p className="text-sm text-gray-500">
              {`${plural(total, 'utilisateur')}, page ${page} sur ${Math.max(totalPages, 1)}`}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={loading || page <= 1}
                onClick={() => dispatch(fetchUsers(page - 1))}
              >
                Précédent
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={loading || page >= totalPages}
                onClick={() => dispatch(fetchUsers(page + 1))}
              >
                Suivant
              </Button>
            </div>
          </div>
        )}
      </Panel>
    </DashboardLayout>
  );
};

export default DashboardEntreprise;
