import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import store from '../store';
import { logout } from '../slices/authSlice';
import { installFakeApi, NETWORK_DOWN, reply, replyError } from '../test/fakeApi';
import { logInAs, renderApp } from '../test/helpers';

const thisMonth = (day) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), day, 9).toISOString();
};

const createProfile = (overrides = {}) => ({
  id: 'user-1',
  username: 'lea',
  email: 'lea@exemple.test',
  firstName: 'Léa',
  lastName: 'Martin',
  role: 'USER',
  vehicles: [{ id: 'v1' }, { id: 'v2' }],
  journeys: [
    { id: 'j1', startTime: thisMonth(1), endTime: null, distance: 30, duration: 40, emissionsCo2: 5.55, startLocation: 'Nice', endLocation: 'Cannes', locationPoints: [] },
    { id: 'j2', startTime: thisMonth(2), endTime: null, distance: 10, duration: 60, emissionsCo2: 0, startLocation: 'Antibes', endLocation: 'Biot', locationPoints: [] },
  ],
  ...overrides,
});

const statistic = (label) => screen.getByText(label, { selector: 'p' }).nextSibling;

const fillTrip = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter un trajet' }));
  await userEvent.type(screen.getByLabelText('Départ'), 'Nice');
  await userEvent.type(screen.getByLabelText('Arrivée'), 'Monaco');
  fireEvent.change(screen.getByLabelText('Date et heure de départ'), { target: { value: '2026-03-04T08:30' } });
  await userEvent.type(screen.getByLabelText('Durée (minutes)'), '35');
  await userEvent.type(screen.getByLabelText('Distance (km)'), '20');
};

beforeEach(() => {
  store.dispatch(logout());
});

test('affiche les données de l\'utilisateur connecté', async () => {
  const calls = installFakeApi({ 'GET /users/profile': reply(200, createProfile()) });
  logInAs();
  renderApp('/dashboard-utilisateur');

  expect(await screen.findByText('Nice → Cannes')).toBeInTheDocument();
  expect(statistic('Mes véhicules')).toHaveTextContent('2');
  expect(statistic('Trajets ce mois')).toHaveTextContent('2');
  expect(statistic('Émissions totales')).toHaveTextContent('5,55 kg');
  expect(statistic('Kilomètres ce mois')).toHaveTextContent('40 km');
  // Rien le mois précédent : aucune évolution n'est affichée.
  expect(screen.queryByText(/par rapport à/)).not.toBeInTheDocument();
  expect(calls[0].authorization).toMatch(/^Bearer /);

  await userEvent.click(screen.getByRole('button', { name: 'Mon compte' }));
  expect(screen.getByText('Léa Martin')).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByText('Léa Martin')).not.toBeInTheDocument();
});

test('compare le mois en cours au précédent, avec le bon signe', async () => {
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 5, 9).toISOString();
  const profile = createProfile();
  profile.journeys.push({ ...profile.journeys[0], id: 'j3', startTime: lastMonth, emissionsCo2: 11.1 });
  installFakeApi({ 'GET /users/profile': reply(200, profile) });
  logInAs();
  renderApp('/dashboard-utilisateur');

  await screen.findByText('Antibes → Biot');
  expect(screen.getByText(/par rapport à/)).toHaveTextContent('-50 %');
  const chart = within(screen.getByRole('table', { name: /par mois/i }));
  expect(chart.getAllByRole('cell').slice(-2).map(({ textContent }) => textContent)).toEqual(['11,1', '5,55']);
});

test('montre le chargement, puis l\'invitation à ajouter un premier trajet', async () => {
  let respond;
  installFakeApi({
    'GET /users/profile': () => new Promise((resolve) => { respond = resolve; }),
  });
  logInAs();
  renderApp('/dashboard-utilisateur');

  expect(screen.getByText('Chargement de vos trajets...')).toBeInTheDocument();
  expect(statistic('Trajets ce mois')).toHaveTextContent('—');

  await waitFor(() => expect(respond).toBeDefined());
  respond(reply(200, createProfile({ vehicles: [], journeys: [] })));

  expect(await screen.findByText(/aucun trajet pour le moment/i)).toBeInTheDocument();
  expect(statistic('Trajets ce mois')).toHaveTextContent('0');
});

test('propose de réessayer quand le serveur ne répond pas', async () => {
  const routes = { 'GET /users/profile': NETWORK_DOWN };
  installFakeApi(routes);
  logInAs();
  renderApp('/dashboard-utilisateur');

  expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de contacter le serveur');
  expect(screen.getByText('Trajets indisponibles.')).toBeInTheDocument();

  routes['GET /users/profile'] = reply(200, createProfile());
  await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

  expect(await screen.findByText('Nice → Cannes')).toBeInTheDocument();
  expect(screen.queryByText(/impossible de contacter/i)).not.toBeInTheDocument();
});

test('enregistre un trajet au format de l\'API et l\'affiche', async () => {
  const calls = installFakeApi({
    'GET /users/profile': reply(200, createProfile({ journeys: [] })),
    'POST /journeys': ({ body }) => reply(201, { id: 'j9', ...body }),
  });
  logInAs();
  renderApp('/dashboard-utilisateur');
  await screen.findByText(/aucun trajet pour le moment/i);

  await fillTrip();
  expect(screen.getByText('3,7 kg CO₂')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('radio', { name: 'À pied' }));
  expect(screen.getByText('0 kg CO₂')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('radio', { name: 'En voiture' }));
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter le trajet' }));

  expect(await screen.findByText('Nice → Monaco')).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const start = new Date('2026-03-04T08:30');
  expect(calls.at(-1).body).toEqual({
    startTime: start.toISOString(),
    endTime: new Date(start.getTime() + 35 * 60000).toISOString(),
    distance: 20,
    duration: 35,
    emissionsCo2: 3.7,
    startLocation: 'Nice',
    endLocation: 'Monaco',
    locationPoints: [],
  });
});

test('une phrase préremplit le trajet, à vérifier avant de l\'enregistrer', async () => {
  const calls = installFakeApi({
    'GET /users/profile': reply(200, createProfile({ journeys: [] })),
    'POST /journeys': ({ body }) => reply(201, { id: 'j9', ...body }),
  });
  logInAs();
  renderApp('/dashboard-utilisateur');
  await screen.findByText(/aucun trajet pour le moment/i);

  await userEvent.type(
    screen.getByLabelText('Écrivez votre trajet en une phrase'),
    'Nice Lyon 470 km en train le 4 mars 2026 à 8h, 4h30{Enter}'
  );
  expect(calls).toHaveLength(1);
  expect(screen.getByLabelText('Départ')).toHaveValue('Nice');
  expect(screen.getByLabelText('Date et heure de départ')).toHaveValue('2026-03-04T08:00');
  expect(screen.getByRole('radio', { name: 'Train' })).toBeChecked();

  await userEvent.click(screen.getByRole('button', { name: 'Ajouter le trajet' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(calls.at(-1).body).toMatchObject({
    startLocation: 'Nice', endLocation: 'Lyon', distance: 470, duration: 270, emissionsCo2: 41.83,
  });
});

test('choisir un mois montre ses trajets, « Et si ? » les rejoue', async () => {
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 5, 9).toISOString();
  const profile = createProfile();
  profile.journeys.push({ ...profile.journeys[0], id: 'j3', startTime: lastMonth, distance: 200, emissionsCo2: 37, endLocation: 'Marseille' });
  installFakeApi({ 'GET /users/profile': reply(200, profile) });
  logInAs();
  renderApp('/dashboard-utilisateur');
  await screen.findByText('Antibes → Biot');

  await userEvent.click(screen.getByRole('button', { name: /: 37 kg de CO₂$/ }));
  expect(screen.getByText('Nice → Marseille')).toBeInTheDocument();
  expect(screen.queryByText('Antibes → Biot')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'En train' }));
  expect(screen.getByText(/19,2 kg de moins/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Tous les mois' }));
  expect(screen.getByText('Antibes → Biot')).toBeInTheDocument();
});

test('la fenêtre d\'ajout garde le focus et le rend en se fermant', async () => {
  installFakeApi({ 'GET /users/profile': reply(200, createProfile()) });
  logInAs();
  renderApp('/dashboard-utilisateur');
  await screen.findByText('Nice → Cannes');
  const opener = screen.getByRole('button', { name: 'Ajouter un trajet' });

  await userEvent.click(opener);
  await userEvent.tab({ shift: true });
  expect(screen.getByRole('button', { name: 'Ajouter le trajet' })).toHaveFocus();
  await userEvent.tab();
  expect(screen.getByLabelText('Départ')).toHaveFocus();

  await userEvent.keyboard('{Escape}');
  expect(opener).toHaveFocus();
});

test('garde la saisie et explique quand l\'enregistrement échoue', async () => {
  installFakeApi({
    'GET /users/profile': reply(200, createProfile({ journeys: [] })),
    'POST /journeys': replyError(404, 'Cannot POST /api/journeys'),
  });
  logInAs();
  renderApp('/dashboard-utilisateur');
  await screen.findByText(/aucun trajet pour le moment/i);

  await fillTrip();
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter le trajet' }));

  const dialog = screen.getByRole('dialog', { name: 'Ajouter un trajet' });
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('pas encore disponible sur le serveur');
  expect(screen.getByLabelText('Arrivée')).toHaveValue('Monaco');
  expect(screen.queryByText('Nice → Monaco')).not.toBeInTheDocument();
});

test('« Trouver un itinéraire » ouvre Google Maps et n\'invente ni distance ni durée', async () => {
  installFakeApi({ 'GET /users/profile': reply(200, createProfile()) });
  logInAs();
  renderApp('/dashboard-utilisateur');

  await userEvent.click(screen.getByRole('button', { name: 'Trouver un itinéraire' }));
  await userEvent.type(screen.getByLabelText('Départ'), 'Nice');
  await userEvent.type(screen.getByLabelText('Destination'), 'Monaco');

  expect(screen.getByRole('link', { name: /ouvrir l'itinéraire/i })).toHaveAttribute(
    'href',
    'https://www.google.com/maps/dir/?api=1&origin=Nice&destination=Monaco&travelmode=driving'
  );
  expect(screen.queryByText('Émissions estimées')).not.toBeInTheDocument();
});

test('« Se déconnecter » du menu ferme la session et efface les données', async () => {
  installFakeApi({ 'GET /users/profile': reply(200, createProfile()) });
  logInAs();
  renderApp('/dashboard-utilisateur');
  await screen.findByText('Nice → Cannes');

  await userEvent.click(screen.getByRole('button', { name: 'Mon compte' }));
  await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));

  expect(window.location.pathname).toBe('/connexion');
  expect(store.getState().user.data).toBeNull();
});

test('une réponse arrivée après la déconnexion n\'est pas gardée', async () => {
  let respond;
  installFakeApi({
    'GET /users/profile': () => new Promise((resolve) => { respond = resolve; }),
  });
  logInAs();
  renderApp('/dashboard-utilisateur');
  await waitFor(() => expect(respond).toBeDefined());

  await userEvent.click(screen.getByRole('button', { name: 'Mon compte' }));
  await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
  respond(reply(200, createProfile()));

  await waitFor(() => expect(store.getState().user.loading).toBe(false));
  await new Promise((resolve) => { setTimeout(resolve, 20); });
  expect(store.getState().user.data).toBeNull();
});

const CAR = { id: 'v1', brand: 'Peugeot', model: '208', year: 2020, licensePlate: 'AB-123-CD' };

const openVehicles = async (routes) => {
  const calls = installFakeApi({ 'GET /users/profile': reply(200, createProfile({ vehicles: [CAR] })), ...routes });
  logInAs();
  renderApp('/dashboard-utilisateur');
  await screen.findByText('Nice → Cannes');
  await userEvent.click(screen.getByRole('button', { name: 'Gérer mes véhicules' }));
  return { calls, dialog: screen.getByRole('dialog', { name: 'Mes véhicules' }) };
};

const fillVehicle = async () => {
  await userEvent.type(screen.getByLabelText('Marque'), 'Renault');
  await userEvent.type(screen.getByLabelText('Modèle'), 'Zoé');
  await userEvent.type(screen.getByLabelText('Année'), '2022');
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter le véhicule' }));
};

test('ajoute un véhicule, sans envoyer l\'immatriculation laissée vide', async () => {
  const { calls, dialog } = await openVehicles({
    'POST /vehicles': ({ body }) => reply(201, { id: 'v2', ...body }),
  });
  expect(within(dialog).getByText('2020 · AB-123-CD')).toBeInTheDocument();

  await fillVehicle();

  expect(await within(dialog).findByText('Renault Zoé')).toBeInTheDocument();
  expect(calls.at(-1).body).toEqual({ brand: 'Renault', model: 'Zoé', year: 2022 });
  expect(statistic('Mes véhicules')).toHaveTextContent('2');
  expect(screen.getByLabelText('Marque')).toHaveValue('');
});

test('garde la saisie quand le véhicule est refusé', async () => {
  const { dialog } = await openVehicles({
    'POST /vehicles': replyError(400, [{ field: 'year', message: 'Année refusée.' }]),
  });

  await fillVehicle();

  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Année refusée.');
  expect(screen.getByLabelText('Marque')).toHaveValue('Renault');
});

test('ne supprime un véhicule qu\'après confirmation', async () => {
  const { calls, dialog } = await openVehicles({ 'DELETE /vehicles/v1': reply(200, '') });

  await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer Peugeot 208' }));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
  expect(calls.some(({ key }) => key.startsWith('DELETE'))).toBe(false);

  await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer Peugeot 208' }));
  await userEvent.click(within(dialog).getByRole('button', { name: /confirmer la suppression/i }));

  expect(await within(dialog).findByText('Aucun véhicule pour le moment.')).toBeInTheDocument();
  expect(calls.at(-1).key).toBe('DELETE /vehicles/v1');
});

test('supprime un trajet depuis la vue d\'ensemble', async () => {
  installFakeApi({
    'GET /users/profile': reply(200, createProfile()),
    'DELETE /journeys/j1': reply(200, { message: 'Journey deleted successfully' }),
    'DELETE /journeys/j2': replyError(500, 'Internal server error'),
  });
  logInAs();
  renderApp('/dashboard-utilisateur');
  await screen.findByText('Nice → Cannes');
  await userEvent.click(screen.getByRole('button', { name: 'Voir tous les trajets' }));

  await userEvent.click(screen.getByRole('button', { name: 'Supprimer le trajet Nice – Cannes' }));
  await userEvent.click(screen.getByRole('button', { name: /confirmer la suppression/i }));
  expect(await screen.findByText('Trajet supprimé.')).toBeInTheDocument();
  expect(screen.queryByText('Nice → Cannes')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Supprimer le trajet Antibes – Biot' }));
  await userEvent.click(screen.getByRole('button', { name: /confirmer la suppression/i }));
  expect(await screen.findByText('Le trajet n\'a pas pu être supprimé. Veuillez réessayer.')).toBeInTheDocument();
  expect(screen.getByText('Antibes → Biot')).toBeInTheDocument();
});
