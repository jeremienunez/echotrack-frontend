import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import store from '../store';
import { logout } from '../slices/authSlice';
import { installFakeApi, reply, replyError } from '../test/fakeApi';
import { logInAs, renderApp } from '../test/helpers';

const USERS = [
  { id: 'u1', username: 'lea', email: 'lea@exemple.test', firstName: 'Léa', lastName: 'Martin', role: 'ADMIN', isActive: true },
  { id: 'u2', username: 'tom', email: 'tom@exemple.test', firstName: '', lastName: '', role: 'USER', isActive: false },
];

const usersReply = ({ params }) => reply(200, {
  users: params.page === 1 ? USERS : [{ ...USERS[1], id: 'u3', username: 'zoe', email: 'zoe@exemple.test' }],
  total: 11,
  page: params.page,
  totalPages: 2,
});

const STATS = {
  users: { total: 11, active: 9 },
  vehicles: 7,
  journeys: { total: 42, distance: 1530.4, emissionsCo2: 203.6 },
  monthly: ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].map((month, index) => (
    { month, journeys: index, emissionsCo2: index * 10 }
  )),
  topUsers: [
    { id: 'u9', username: 'karim', firstName: 'Karim', lastName: 'Benali', journeys: 12, emissionsCo2: 80 },
    { id: 'u8', username: 'nora', firstName: null, lastName: null, journeys: 1, emissionsCo2: 20.5 },
  ],
};

const ROUTES = { 'GET /admin/users': usersReply, 'GET /admin/stats': reply(200, STATS) };

// Le grand chiffre du mois choisi, juste sous son nom.
const headline = () => screen.getAllByRole('heading', { level: 2 })[0].nextSibling;

beforeEach(() => {
  store.dispatch(logout());
});

test('affiche les utilisateurs de l\'API, page par page', async () => {
  const calls = installFakeApi(ROUTES);
  logInAs({ role: 'ADMIN' });
  renderApp('/dashboard-entreprise');

  const row = (await screen.findByText('tom@exemple.test')).closest('tr');
  expect(within(row).getByText('Utilisateur')).toBeInTheDocument();
  expect(within(row).getByText('inactif')).toBeInTheDocument();
  expect(screen.getByText('Léa Martin')).toBeInTheDocument();
  expect(screen.getByText('11 utilisateurs, page 1 sur 2')).toBeInTheDocument();
  expect(calls.find(({ key }) => key === 'GET /admin/users').params).toEqual({ page: 1, limit: 10 });

  await userEvent.click(screen.getByRole('button', { name: 'Suivant' }));

  expect(await screen.findByText('zoe@exemple.test')).toBeInTheDocument();
  expect(screen.getByText('11 utilisateurs, page 2 sur 2')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Suivant' })).toBeDisabled();
});

test('la recherche filtre la liste affichée', async () => {
  installFakeApi(ROUTES);
  logInAs({ role: 'ADMIN' });
  renderApp('/dashboard-entreprise');
  await screen.findByText('tom@exemple.test');

  await userEvent.type(screen.getByPlaceholderText(/rechercher/i), 'LÉA');
  expect(screen.queryByText('tom@exemple.test')).not.toBeInTheDocument();
  expect(screen.getByText('lea@exemple.test')).toBeInTheDocument();

  await userEvent.type(screen.getByPlaceholderText(/rechercher/i), 'xyz');
  expect(screen.getByText('Aucun utilisateur trouvé.')).toBeInTheDocument();
});

test('un refus de l\'API est expliqué et ne ferme pas la session', async () => {
  const routes = {
    'GET /admin/users': replyError(403, 'Forbidden resource'),
    'GET /admin/stats': replyError(403, 'Forbidden resource'),
  };
  installFakeApi(routes);
  logInAs({ role: 'ADMIN' });
  renderApp('/dashboard-entreprise');

  expect(await screen.findByRole('alert')).toHaveTextContent('Vous n\'avez pas les droits nécessaires');
  expect(window.location.pathname).toBe('/dashboard-entreprise');
  expect(screen.getByText('Utilisateurs indisponibles.')).toBeInTheDocument();

  Object.assign(routes, ROUTES);
  await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
  expect(await screen.findByText('tom@exemple.test')).toBeInTheDocument();
  await waitFor(() => expect(headline()).toHaveTextContent('50 kg'));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('affiche les chiffres de toute l\'entreprise', async () => {
  installFakeApi(ROUTES);
  logInAs({ role: 'ADMIN' });
  renderApp('/dashboard-entreprise');
  expect(headline()).toHaveTextContent('—');

  expect(await screen.findByText(/Depuis le début/)).toHaveTextContent(
    'Depuis le début : 9 comptes actifs sur 11, 7 véhicules, 42 trajets, 1 530 km et 204 kg de CO₂.'
  );
  expect(headline()).toHaveTextContent('50 kg');
  expect(screen.getByText('10 kg de plus qu\'en novembre.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'août : 10 kg de CO₂' }));
  expect(headline()).toHaveTextContent('10 kg');

  const months = within(screen.getByRole('table', { name: /par mois/i })).getAllByRole('row');
  expect(months).toHaveLength(6);
  expect(months[0]).toHaveTextContent('juil.0');
  expect(months[5]).toHaveTextContent('déc.50');

  const ranking = screen.getAllByRole('listitem').map(({ textContent }) => textContent);
  expect(ranking).toEqual(['Karim Benali80 kg', 'nora20,5 kg']);
});

test('une API sans la route des chiffres laisse la liste des comptes utilisable', async () => {
  installFakeApi({ 'GET /admin/users': usersReply });
  logInAs({ role: 'ADMIN' });
  renderApp('/dashboard-entreprise');

  expect(await screen.findByRole('alert')).toHaveTextContent('Chiffres indisponibles');
  expect(await screen.findByText('tom@exemple.test')).toBeInTheDocument();
  expect(headline()).toHaveTextContent('—');
});
