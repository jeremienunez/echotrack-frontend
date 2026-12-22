import { fireEvent, screen } from '@testing-library/react';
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

  expect(screen.getByText('En voiture').nextSibling).toHaveTextContent('18,5 kg');
  expect(screen.getByText('Train').nextSibling).toHaveTextContent('8,9 kg');
  expect(screen.getByText('À vélo').nextSibling).toHaveTextContent('0 kg');
});

test('l\'accueil ne propose rien qui ne marche pas', () => {
  renderApp();

  // Le seul champ est le curseur du calculateur : ni contact, ni newsletter sans route dans l'API.
  expect(document.querySelectorAll('form')).toHaveLength(0);
  expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  expect(screen.queryByRole('button', { name: 'Ouvrir le chatbot' })).not.toBeInTheDocument();
});

test('une adresse inconnue affiche une page dédiée qui ramène à l\'accueil', async () => {
  renderApp('/adresse-inconnue');

  expect(screen.getByRole('heading', { name: 'Page introuvable' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: /retour à l'accueil/i }));

  expect(window.location.pathname).toBe('/');
  expect(screen.getByRole('heading', { level: 1, name: /trajets de votre flotte/i })).toBeInTheDocument();
});
