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

test('la phrase à trous applique les facteurs de l\'application', async () => {
  renderApp();
  const amount = () => document.querySelector('#essayer [aria-live]');
  expect(amount()).toHaveTextContent('86,95 kg de CO₂');

  fireEvent.change(screen.getByLabelText('Distance (km)'), { target: { value: '100' } });
  expect(amount()).toHaveTextContent('18,5 kg');

  const demo = within(document.querySelector('#essayer'));
  await userEvent.click(demo.getByRole('radio', { name: 'Train' }));
  expect(amount()).toHaveTextContent('8,9 kg');
  expect(screen.getByText(/100 km × 0,089 kg par kilomètre/)).toBeInTheDocument();
  await userEvent.click(demo.getByRole('radio', { name: 'Vélo' }));
  expect(amount()).toHaveTextContent('0 kg');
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

test('le véhicule de l\'animation se choisit sans toucher à l\'essai de saisie', async () => {
  renderApp();
  const scene = within(screen.getByRole('region', { name: 'Du trajet au bilan' }));

  await userEvent.click(scene.getByRole('radio', { name: 'Avion', hidden: true }));

  expect(scene.getByRole('radio', { name: 'Avion', hidden: true })).toBeChecked();
  expect(within(document.querySelector('#essayer')).getByRole('radio', { name: 'Voiture' })).toBeChecked();
  expect(scene.getByText('Trajets d\'exemple')).toBeInTheDocument();
});

describe('avec moins de mouvement', () => {
  afterEach(() => { delete window.matchMedia; });

  test('le récit garde ses textes et montre une vue fixe à la fois', () => {
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    renderApp();

    expect(screen.getByRole('heading', { level: 1, name: 'Chaque trajet laisse une trace.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nice – Lyon, en une seule trace.' })).toBeInTheDocument();
    expect(document.querySelector('picture img')).toHaveAttribute('alt', '');
  });
});
