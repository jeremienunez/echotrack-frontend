// Parcours complet du compte : inscription, connexion, pages protégées, session, déconnexion.
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import store from './store';
import api from './services/api';
import { logout } from './slices/authSlice';
import { createToken, renderApp } from './test/helpers';
import { installFakeApi, NETWORK_DOWN, reply, replyError } from './test/fakeApi';

const PASSWORD = 'MotDePasse1!';

const loginReply = (options) => reply(200, { accessToken: createToken(options), expiresIn: 3600 });

const logIn = async (email = 'lea@exemple.test') => {
  const emailField = screen.getByLabelText('Email');
  await userEvent.clear(emailField);
  await userEvent.type(emailField, email);
  await userEvent.type(screen.getByLabelText('Mot de passe'), PASSWORD);
  await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));
};

// Le tableau de bord apparaît avant la fin du changement de page : on attend l'adresse.
const arriveOn = (path) => waitFor(() => expect(window.location.pathname).toBe(path));

const signUp = async ({ confirm = PASSWORD } = {}) => {
  await userEvent.type(screen.getByLabelText('Nom d\'utilisateur'), 'lea');
  await userEvent.type(screen.getByLabelText('Email'), 'lea@exemple.test');
  await userEvent.type(screen.getByLabelText('Mot de passe'), PASSWORD);
  await userEvent.type(screen.getByLabelText('Confirmer le mot de passe'), confirm);
  await userEvent.click(screen.getByRole('button', { name: 'Créer un compte' }));
};

const PROFILE = reply(200, { id: 'user-1', username: 'lea', email: 'lea@exemple.test', vehicles: [], journeys: [] });

const EMPTY_STATS = reply(200, {
  users: { total: 1, active: 1 },
  vehicles: 0,
  journeys: { total: 0, distance: 0, emissionsCo2: 0 },
  monthly: [],
  topUsers: [],
});

beforeEach(() => {
  store.dispatch(logout());
});

describe('inscription', () => {
  test('crée le compte puis mène à la connexion, email déjà rempli', async () => {
    const calls = installFakeApi({
      'POST /auth/register': reply(201, {
        statusCode: 201,
        message: 'Utilisateur créé avec succès',
        data: { id: 'user-1', username: 'lea', email: 'lea@exemple.test', role: 'USER' },
      }),
    });
    renderApp('/inscription');

    await signUp();

    await waitFor(() => expect(window.location.pathname).toBe('/connexion'));
    expect(screen.getByLabelText('Email')).toHaveValue('lea@exemple.test');
    expect(await screen.findByText(/inscription réussie/i)).toBeInTheDocument();
    // L'API refuse tout champ qu'elle ne connaît pas : la confirmation du mot de passe ne part pas.
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('http://api.test/api/auth/register');
    expect(calls[0].body).toEqual({ username: 'lea', email: 'lea@exemple.test', password: PASSWORD });
  });

  test('affiche le refus de l\'API quand l\'email est déjà pris', async () => {
    installFakeApi({
      'POST /auth/register': replyError(409, 'Un utilisateur avec cet email existe déjà'),
    });
    renderApp('/inscription');

    await signUp();

    expect(await screen.findByRole('alert')).toHaveTextContent('Un utilisateur avec cet email existe déjà');
    expect(window.location.pathname).toBe('/inscription');
  });

  test('affiche les erreurs de validation renvoyées champ par champ', async () => {
    installFakeApi({
      'POST /auth/register': replyError(400, [{ field: 'email', message: 'Adresse email invalide.' }]),
    });
    renderApp('/inscription');

    await signUp();

    expect(await screen.findByRole('alert')).toHaveTextContent('Adresse email invalide.');
  });

  test('n\'appelle pas l\'API quand les mots de passe diffèrent', async () => {
    const calls = installFakeApi({});
    renderApp('/inscription');

    await signUp({ confirm: 'Autre1!!' });

    expect(await screen.findByText('Les mots de passe doivent correspondre.')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  test('« Se connecter » mène à la page de connexion', async () => {
    renderApp('/inscription');

    await userEvent.click(screen.getByRole('link', { name: 'Se connecter' }));

    expect(window.location.pathname).toBe('/connexion');
  });
});

describe('connexion', () => {
  test('un utilisateur arrive sur son tableau de bord', async () => {
    const calls = installFakeApi({ 'POST /auth/login': loginReply(), 'GET /users/profile': PROFILE });
    renderApp('/connexion');

    await logIn();

    await arriveOn('/dashboard-utilisateur');
    expect(await screen.findByRole('heading', { name: 'Mes trajets' })).toBeInTheDocument();
    expect(calls[0].body).toEqual({ email: 'lea@exemple.test', password: PASSWORD });
  });

  test('un administrateur arrive sur le tableau de bord entreprise', async () => {
    installFakeApi({
      'POST /auth/login': loginReply({ role: 'ADMIN' }),
      'GET /admin/users': reply(200, { users: [], total: 0, page: 1, totalPages: 0 }),
      'GET /admin/stats': EMPTY_STATS,
    });
    renderApp('/connexion');

    await logIn();

    await arriveOn('/dashboard-entreprise');
    expect(await screen.findByRole('heading', { name: 'Tableau de bord entreprise' })).toBeInTheDocument();
  });

  test('affiche le refus de l\'API quand les identifiants sont faux', async () => {
    installFakeApi({ 'POST /auth/login': replyError(401, 'Identifiants invalides') });
    renderApp('/connexion');

    await logIn();

    expect(await screen.findByRole('alert')).toHaveTextContent('Identifiants invalides');
    expect(screen.queryByText(/session a expiré/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeEnabled();
  });

  test('le dit quand le serveur ne répond pas', async () => {
    installFakeApi({ 'POST /auth/login': NETWORK_DOWN });
    renderApp('/connexion');

    await logIn();

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de contacter le serveur');
  });
});

describe('session', () => {
  test.each(['/dashboard-utilisateur', '/dashboard-entreprise'])(
    '%s renvoie un visiteur vers la connexion',
    async (path) => {
      renderApp(path);
      expect(window.location.pathname).toBe('/connexion');
      expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    }
  );

  test('un utilisateur simple ne peut pas ouvrir le tableau de bord entreprise', async () => {
    installFakeApi({ 'POST /auth/login': loginReply(), 'GET /users/profile': PROFILE });
    const { unmount } = renderApp('/connexion');
    await logIn();
    await arriveOn('/dashboard-utilisateur');
    unmount();

    renderApp('/dashboard-entreprise');

    expect(window.location.pathname).toBe('/dashboard-utilisateur');
  });

  test('un 401 sur une requête authentifiée ramène à la connexion avec une explication', async () => {
    const calls = installFakeApi({
      'POST /auth/login': loginReply(),
      'GET /users/profile': PROFILE,
      'GET /vehicles': replyError(401, 'Votre session a expiré, veuillez vous reconnecter.'),
    });
    renderApp('/connexion');
    await logIn();
    await arriveOn('/dashboard-utilisateur');

    await api.get('/vehicles').catch(() => {});

    await arriveOn('/connexion');
    expect(await screen.findByRole('status')).toHaveTextContent('Votre session a expiré');
    expect(localStorage.getItem('user')).toBeNull();
    expect(calls.find(({ key }) => key === 'GET /vehicles').authorization).toMatch(/^Bearer .+\..+\..+$/);
  });

  test('se déconnecter efface la session', async () => {
    installFakeApi({ 'POST /auth/login': loginReply(), 'GET /users/profile': PROFILE });
    renderApp('/connexion');
    await logIn();
    await arriveOn('/dashboard-utilisateur');

    await userEvent.click(await screen.findByRole('button', { name: 'Mon compte' }));
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    await arriveOn('/connexion');
    expect(localStorage.getItem('user')).toBeNull();
  });
});
