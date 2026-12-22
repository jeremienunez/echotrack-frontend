import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './test/helpers';

test('affiche la page d\'accueil avec ses accès au compte', () => {
  renderApp();

  expect(
    screen.getByRole('heading', { level: 1, name: /gestion intelligente de flotte/i })
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Connexion' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Commencer' })).toBeInTheDocument();
});

test('le bouton Connexion de l\'accueil ouvre le formulaire de connexion', async () => {
  renderApp();

  await userEvent.click(screen.getByRole('button', { name: 'Connexion' }));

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

test('« Demander une Démo » mène au formulaire de contact de l\'accueil', async () => {
  const scrolledTo = [];
  const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function record() {
    scrolledTo.push(this.id);
  });
  renderApp();

  await userEvent.click(screen.getByRole('button', { name: 'Demander une Démo' }));

  expect(window.location.pathname).toBe('/');
  expect(scrolledTo).toEqual(['contact']);
  scrollIntoView.mockRestore();
});

test('le formulaire de contact n\'annonce pas un envoi qui n\'a pas lieu', async () => {
  renderApp();

  await userEvent.type(screen.getByPlaceholderText('Votre nom'), 'Léa');
  await userEvent.type(screen.getByPlaceholderText('Votre email'), 'lea@exemple.test');
  await userEvent.type(screen.getByPlaceholderText('Votre message'), 'Bonjour');
  await userEvent.click(screen.getByRole('button', { name: /envoyer le message/i }));

  expect(await screen.findByText(/votre message n'a pas été transmis/i)).toBeInTheDocument();
});

test('une adresse inconnue affiche une page dédiée qui ramène à l\'accueil', async () => {
  renderApp('/adresse-inconnue');

  expect(screen.getByRole('heading', { name: 'Page introuvable' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: /retour à l'accueil/i }));

  expect(window.location.pathname).toBe('/');
  expect(screen.getByRole('heading', { level: 1, name: /gestion intelligente/i })).toBeInTheDocument();
});
