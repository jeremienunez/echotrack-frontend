import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './test/helpers';

test('affiche la page d\'accueil avec ses accès au compte', () => {
  renderApp();

  expect(
    screen.getByRole('heading', { level: 1, name: 'Chaque trajet laisse une trace.' })
  ).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Connexion' })).toHaveAttribute('href', '/connexion');
  expect(screen.getByRole('link', { name: 'Commencer' })).toHaveAttribute('href', '/inscription');
  expect(screen.getByRole('link', { name: 'Créer un compte' })).toHaveAttribute('href', '/inscription');
});

test('le lien Connexion de l\'accueil ouvre le formulaire de connexion', async () => {
  renderApp();

  await userEvent.click(screen.getByRole('link', { name: 'Connexion' }));

  expect(window.location.pathname).toBe('/connexion');
  expect(screen.getByLabelText('Email')).toBeInTheDocument();
  expect(screen.getByLabelText('Mot de passe')).toBeInTheDocument();
});

test('/inscription affiche le formulaire de création de compte', () => {
  renderApp('/inscription');

  expect(screen.getByRole('heading', { name: 'Créer un compte' })).toBeInTheDocument();
  expect(screen.getByLabelText('Nom d\'utilisateur')).toBeInTheDocument();
  expect(screen.getByLabelText('Confirmer le mot de passe')).toBeInTheDocument();
});

test('la fenêtre des conditions d\'utilisation se ferme avec la touche Échap', async () => {
  renderApp();

  await userEvent.click(screen.getByRole('button', { name: /conditions d'utilisation/i }));
  expect(screen.getByRole('dialog', { name: /conditions générales/i })).toBeInTheDocument();

  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: /conditions générales/i })).not.toBeInTheDocument();
});

test('le lien de confidentialité ouvre la partie données personnelles, sans quitter la page', async () => {
  const scrolledTo = [];
  const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function record() {
    scrolledTo.push(this.id);
  });
  renderApp();

  await userEvent.click(screen.getByRole('button', { name: /politique de confidentialité/i }));

  expect(window.location.pathname).toBe('/');
  expect(screen.getByRole('dialog', { name: /conditions générales/i })).toBeInTheDocument();
  expect(scrolledTo).toEqual(['terms-donnees-personnelles']);
  scrollIntoView.mockRestore();
});

const story = () => within(screen.getByRole('region', { name: 'Du trajet au bilan' }));

test('la phrase à trous applique les facteurs de l\'application', async () => {
  renderApp();
  const amount = () => document.querySelector('[aria-live="polite"]');
  expect(amount()).toHaveTextContent('470 km × 0,185 = 86,95 kg de CO₂');

  fireEvent.change(screen.getByLabelText('Distance (km)'), { target: { value: '100' } });
  expect(amount()).toHaveTextContent('18,5 kg');

  await userEvent.click(story().getByRole('radio', { name: 'Train' }));
  expect(amount()).toHaveTextContent('100 km × 0,089 = 8,9 kg de CO₂');
  await userEvent.click(story().getByRole('radio', { name: 'Vélo' }));
  expect(amount()).toHaveTextContent('= 0 kg');

  // Une distance effacée ne casse rien.
  fireEvent.change(screen.getByLabelText('Distance (km)'), { target: { value: '' } });
  expect(amount()).toHaveTextContent('0 km');
});

test('sans 3D, l\'essai garde les crêtes des mois, dessinées à plat', async () => {
  // jsdom n'a pas de WebGL : on arrive directement à la fin du récit.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top: -10000, height: 800, width: 1280 });
  renderApp();

  const december = await screen.findByRole('group', { name: 'Choisir un mois' });
  const lastMonth = () => within(december).getAllByRole('button').at(-1);
  expect(lastMonth()).toHaveAccessibleName(/119 kg de CO₂$/);
  await userEvent.click(story().getByRole('radio', { name: 'Vélo' }));
  expect(lastMonth()).toHaveAccessibleName(/31,82 kg de CO₂$/);
  // Une crête dessinée par mois.
  expect(december.querySelectorAll('svg path')).toHaveLength(6);
  vi.restoreAllMocks();
});

test('l\'accueil ne propose rien qui ne marche pas', () => {
  renderApp();

  // Ni contact, ni newsletter sans route dans l'API : les seuls champs de texte sont l'essai de saisie, sans envoi.
  expect(screen.getAllByRole('textbox')).toEqual([screen.getByLabelText('Départ'), screen.getByLabelText('Arrivée')]);
  expect(document.querySelectorAll('[type="submit"]')).toHaveLength(0);
  expect(screen.queryByRole('button', { name: 'Ouvrir le chatbot' })).not.toBeInTheDocument();
});

test('une adresse inconnue affiche une page dédiée qui ramène à l\'accueil', async () => {
  renderApp('/adresse-inconnue');

  expect(screen.getByRole('heading', { name: 'Page introuvable' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: /retour à l'accueil/i }));

  expect(window.location.pathname).toBe('/');
  expect(screen.getByRole('heading', { level: 1, name: 'Chaque trajet laisse une trace.' })).toBeInTheDocument();
});

test('l\'animation passe par chaque véhicule au défilement, sans bouton', () => {
  renderApp();

  ['En voiture', 'En bus', 'En train', 'En avion', 'À vélo', 'À pied'].forEach((start) => {
    expect(story().getByRole('heading', { name: new RegExp(`^${start}, `) })).toBeInTheDocument();
  });
  // Les seuls choix de véhicule sont ceux de l'essai.
  expect(story().getAllByRole('radio').every(({ name }) => name === 'demo-mode')).toBe(true);
  expect(story().getByText('Trajet d\'exemple')).toBeInTheDocument();
});

describe('avec moins de mouvement', () => {
  afterEach(() => { delete window.matchMedia; });

  test('le récit garde ses textes et montre une vue fixe à la fois', () => {
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    renderApp();

    expect(screen.getByRole('heading', { level: 1, name: 'Chaque trajet laisse une trace.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Toute la trace, d\'un seul regard.' })).toBeInTheDocument();
    expect(document.querySelector('picture img')).toHaveAttribute('alt', '');
  });
});
