import { screen, within } from '@testing-library/react';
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

beforeEach(() => {
  store.dispatch(logout());
});

test('affiche les utilisateurs de l\'API, page par page', async () => {
  const calls = installFakeApi({ 'GET /admin/users': usersReply });
  logInAs({ role: 'ADMIN' });
  renderApp('/dashboard-entreprise');

  const row = (await screen.findByText('tom@exemple.test')).closest('tr');
  expect(within(row).getByText('Utilisateur')).toBeInTheDocument();
  expect(within(row).getByText('Inactif')).toBeInTheDocument();
  expect(screen.getByText('Léa Martin')).toBeInTheDocument();
  expect(screen.getByText('11 utilisateurs, page 1 sur 2')).toBeInTheDocument();
  expect(calls[0].params).toEqual({ page: 1, limit: 10 });

  await userEvent.click(screen.getByRole('button', { name: 'Suivant' }));

  expect(await screen.findByText('zoe@exemple.test')).toBeInTheDocument();
  expect(screen.getByText('11 utilisateurs, page 2 sur 2')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Suivant' })).toBeDisabled();
});

test('la recherche filtre la liste affichée', async () => {
  installFakeApi({ 'GET /admin/users': usersReply });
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
  const routes = { 'GET /admin/users': replyError(403, 'Forbidden resource') };
  installFakeApi(routes);
  logInAs({ role: 'ADMIN' });
  renderApp('/dashboard-entreprise');

  expect(await screen.findByRole('alert')).toHaveTextContent('Vous n\'avez pas les droits nécessaires');
  expect(window.location.pathname).toBe('/dashboard-entreprise');
  expect(screen.getByText('Utilisateurs indisponibles.')).toBeInTheDocument();

  routes['GET /admin/users'] = usersReply;
  await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
  expect(await screen.findByText('tom@exemple.test')).toBeInTheDocument();
});

test('les sections sans route dans l\'API sont signalées comme des exemples', async () => {
  installFakeApi({ 'GET /admin/users': usersReply });
  logInAs({ role: 'ADMIN' });
  renderApp('/dashboard-entreprise');
  await screen.findByText('tom@exemple.test');
  expect(screen.queryByText(/données d'exemple/i)).not.toBeInTheDocument();

  for (const section of ['Tableau de Bord', 'Trajets', 'Statistiques', 'Configuration', 'Erreurs']) {
    await userEvent.click(screen.getByRole('button', { name: section }));
    expect(screen.getByText(/pas encore reliée à l'API/i)).toBeInTheDocument();
  }
});

test('sur mobile, la page affiche son contenu sans devoir toucher une icône', async () => {
  const { innerWidth } = window;
  window.innerWidth = 390;
  installFakeApi({ 'GET /admin/users': usersReply });
  logInAs({ role: 'ADMIN' });
  renderApp('/dashboard-entreprise');

  expect(await screen.findByText('tom@exemple.test')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Statistiques' }));
  expect(screen.getByRole('heading', { name: 'Statistiques Générales' })).toBeInTheDocument();
  window.innerWidth = innerWidth;
});
