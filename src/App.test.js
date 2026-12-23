import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './test/helpers';

test('affiche la page d\'accueil avec ses accès au compte', () => {
  renderApp();

  expect(
    screen.getByRole('heading', { level: 1, name: /trajets de votre flotte/i })
  ).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Connexion' })).toHaveAttribute('href', '/connexion');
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

test('le calculateur applique les facteurs de l\'application à la distance choisie', () => {
  renderApp();

  fireEvent.change(screen.getByLabelText('Distance du trajet'), { target: { value: '100' } });

  const amountOf = (mode) => screen.getByText(mode, { selector: 'dt' }).nextSibling;
  expect(amountOf('En voiture')).toHaveTextContent('18,5 kg');
  expect(amountOf('Train')).toHaveTextContent('8,9 kg');
  expect(amountOf('À vélo')).toHaveTextContent('0 kg');
});

test('l\'accueil ne propose rien qui ne marche pas', () => {
  renderApp();

  // Ni contact, ni newsletter sans route dans l'API : le seul champ de texte est l'essai de saisie, sans envoi.
  expect(screen.getAllByRole('textbox')).toEqual([screen.getByLabelText('Écrivez votre trajet en une phrase')]);
  expect(document.querySelectorAll('[type="submit"]')).toHaveLength(0);
  expect(screen.queryByRole('button', { name: 'Ouvrir le chatbot' })).not.toBeInTheDocument();
});

test('une adresse inconnue affiche une page dédiée qui ramène à l\'accueil', async () => {
  renderApp('/adresse-inconnue');

  expect(screen.getByRole('heading', { name: 'Page introuvable' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: /retour à l'accueil/i }));

  expect(window.location.pathname).toBe('/');
  expect(screen.getByRole('heading', { level: 1, name: /trajets de votre flotte/i })).toBeInTheDocument();
});

test('l\'essai de saisie montre ce qui est compris et ce qui manque', () => {
  renderApp();

  fireEvent.change(screen.getByLabelText('Écrivez votre trajet en une phrase'), { target: { value: 'Nice Toulon 150 km' } });

  const understood = within(screen.getByRole('list', { name: 'Ce qui est compris' })).getAllByRole('listitem');
  expect(understood.map(({ textContent }) => textContent)).toEqual([
    'Nice → Toulon', '150 km', 'Mode ?', 'Départ ?', 'Durée ?', '27,75 kg CO₂',
  ]);
});

test('le tableau de bord d\'essai annonce des données de démonstration et suit le mois choisi', async () => {
  renderApp();

  expect(screen.getAllByText(/données de démonstration/i).length).toBeGreaterThan(0);
  const months = screen.getAllByRole('button', { name: /kg de CO₂$/ });
  expect(months).toHaveLength(6);
  await userEvent.click(months[2]);
  expect(months[2]).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('Nice → Antibes')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'À vélo' }));
  expect(screen.getByText(/119 kg de moins/)).toBeInTheDocument();
});

describe('avec moins de mouvement', () => {
  afterEach(() => { delete window.matchMedia; });

  test('le récit s\'affiche en images fixes, avec le même titre', () => {
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    renderApp();

    expect(screen.getByRole('heading', { level: 1, name: /trajets de votre flotte/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'La surface est le CO₂' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Véhicule de l\'animation' })).not.toBeInTheDocument();
  });
});
