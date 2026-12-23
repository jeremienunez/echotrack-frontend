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

const statistic = (label) => screen.getByText(label).nextSibling;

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
  expect(statistic('Mes Véhicules')).toHaveTextContent('2');
  expect(statistic('Trajets ce mois')).toHaveTextContent('2');
  expect(statistic('Émissions Totales')).toHaveTextContent('5,55 kg');
  expect(statistic('Réduction sur un mois')).toHaveTextContent('N/A');
  expect(calls[0].authorization).toMatch(/^Bearer /);

  await userEvent.click(screen.getByRole('button', { name: 'Mon compte' }));
  expect(screen.getByText('Léa Martin')).toBeInTheDocument();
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
  await userEvent.selectOptions(screen.getByLabelText('Mode de Transport'), 'WALKING');
  expect(screen.getByText('0 kg CO₂')).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText('Mode de Transport'), 'DRIVING');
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

  const dialog = screen.getByRole('dialog', { name: 'Ajouter un Trajet' });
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

test('« Se Déconnecter » du menu ferme la session et efface les données', async () => {
  installFakeApi({ 'GET /users/profile': reply(200, createProfile()) });
  logInAs();
  renderApp('/dashboard-utilisateur');
  await screen.findByText('Nice → Cannes');

  await userEvent.click(screen.getByRole('button', { name: 'Mon compte' }));
  await userEvent.click(screen.getByText('Se Déconnecter', { selector: 'header button' }));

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

  await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
  respond(reply(200, createProfile()));

  await waitFor(() => expect(store.getState().user.loading).toBe(false));
  await new Promise((resolve) => { setTimeout(resolve, 20); });
  expect(store.getState().user.data).toBeNull();
});
