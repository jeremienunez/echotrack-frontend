# EchoTrack, le site

Interface web d'EchoTrack, une application de suivi des trajets et de leurs émissions de CO₂ : page d'accueil publique, inscription, connexion, tableau de bord utilisateur et tableau de bord entreprise.

L'API est dans un dépôt séparé : [echo-track-backend](https://github.com/jeremienunez/echo-track-backend).

![Page d'accueil d'EchoTrack](src/assets/captures/accueil.webp)

## Captures d'écran

Prises sur l'application lancée avec sa vraie API, remplie de données de démonstration.

### Tableau de bord utilisateur

![Tableau de bord utilisateur : chiffres du mois, émissions par mois, véhicules et derniers trajets](src/assets/captures/tableau-utilisateur.webp)

### Tableau de bord entreprise

![Tableau de bord entreprise : totaux, émissions par mois et utilisateurs qui émettent le plus](src/assets/captures/tableau-entreprise.webp)

### Ajout d'un trajet

![Fenêtre d'ajout d'un trajet, avec l'estimation de CO₂](src/assets/captures/ajout-trajet.webp)

### Sur téléphone

<p>
  <img src="src/assets/captures/accueil-mobile.webp" width="260" alt="Page d'accueil sur un téléphone">
  <img src="src/assets/captures/tableau-utilisateur-mobile.webp" width="260" alt="Tableau de bord utilisateur sur un téléphone">
</p>

## Technologies

React 18, React Router 7, Redux Toolkit, Formik et Yup, Tailwind CSS 3, Recharts, Vite 8, Vitest et Testing Library, oxlint.

## Démarrer

Il faut Node.js 22.22.2 ou plus récent (ou 24.15 et plus).

```bash
npm ci
cp .env.example .env
npm start
```

Le site s'ouvre sur <http://localhost:4000>. Pour se connecter, l'API doit tourner sur l'adresse donnée par `REACT_APP_API_BASE_URL` (par défaut <http://localhost:3000>). L'API n'accepte que les appels venant de <http://localhost:4000>, d'où le port 4000 par défaut du site.

## Réglages

Ils se font dans `.env` (voir `.env.example`) ou dans les variables d'environnement de l'hébergeur, avant le build.

| Variable | Rôle | Valeur par défaut |
| --- | --- | --- |
| `REACT_APP_API_BASE_URL` | Adresse de l'API, sans `/api` à la fin | `http://localhost:3000` |
| `REACT_APP_GOOGLE_MAPS_API_KEY` | Facultative : carte des itinéraires | aucune |
| `REACT_APP_GEMINI_API_KEY` | Facultative : assistant de discussion | aucune |
| `PORT` | Port du serveur de développement | `4000` |

Toute variable `REACT_APP_*` est écrite en clair dans le JavaScript envoyé au navigateur : n'y mettre aucun secret, et restreindre les clés Google (domaine, API autorisée, quota).

## Ce qui fonctionne

| Partie | État |
| --- | --- |
| Inscription, connexion, déconnexion, session expirée | Relié à l'API |
| Tableau de bord utilisateur : profil, trajets, émissions, véhicules (ajouter, supprimer) | Relié à l'API |
| Tableau de bord entreprise (rôle `ADMIN`) : totaux, émissions par mois, plus fortes émissions, liste des comptes | Relié à l'API, en lecture seule |
| Calculateur de la page d'accueil | Même calcul que l'ajout d'un trajet |
| Assistant de discussion | Affiché seulement avec une clé Gemini |
| Mot de passe oublié | Pas encore disponible, l'interface le dit |

Routes de l'API utilisées : `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/users/profile`, `POST` et `DELETE /api/journeys`, `POST` et `DELETE /api/vehicles`, `GET /api/admin/users`, `GET /api/admin/stats`.

Les émissions d'un trajet sont estimées à partir de la distance saisie et d'un facteur fixe par mode de transport (`src/utils/journeys.js`). L'API n'enregistre pas le mode de transport.

## Commandes

| Commande | Effet |
| --- | --- |
| `npm start` | Serveur de développement |
| `npm run lint` | Analyse du code avec oxlint, règles dans `.oxlintrc.json` |
| `npm test` | Tests (mode surveillance dans un terminal, une seule passe en CI) |
| `npm run build` | Version de production dans `build/` |

La CI (`.github/workflows/ci.yml`) lance `npm ci`, le lint, les tests et le build sur chaque pull request. Elle ne déploie rien. Les tests ne joignent aucun serveur : `src/test/fakeApi.js` remplace le transport HTTP, et un appel réseau non simulé les fait échouer.

## Organisation du code

```
src/
  App.js        routes
  config.js     adresse de l'API
  pages/        une page par route
  components/   composants partagés et fenêtres
  services/     appels à l'API
  slices/       état Redux
  utils/        fonctions et hooks partagés
  assets/       captures d'écran
  test/         fausse couche HTTP et aides pour les tests
```
