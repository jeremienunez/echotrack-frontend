# EchoTrack, le site

Interface web d'EchoTrack, une application de suivi des trajets et de leurs émissions de CO₂ : page d'accueil publique, inscription, connexion, tableau de bord utilisateur et tableau de bord entreprise.

L'API est dans un dépôt séparé : [echo-track-backend](https://github.com/jeremienunez/echo-track-backend).

![La scène d'accueil : une voiture laisse derrière elle une trace de CO₂](src/assets/scene/route.jpg)

## Le principe

Chaque trajet laisse une trace. Sa longueur est la distance, sa hauteur le CO₂ par kilomètre, donc sa surface est le CO₂ du trajet. La même trace se retrouve dans la scène 3D de l'accueil, dans la saisie et dans la liste des trajets.

Deux couleurs Pantone seulement, définies dans `src/theme/colors.js` :

- **Pantone 7449 C** (`#41273b`), prune : l'interface et les véhicules.
- **Pantone Warm Red C** (`#f9423a`) : le CO₂ et le logo, rien d'autre.

Les neutres partent de Pantone 11-4201 Cloud Dancer (`#f0eee9`) et de Pantone Warm Gray 1 C (`#d7d2cb`). Les valeurs pour écran sont des équivalences : pour l'impression, se fier au nuancier.

Le trajet de l'accueil passe par tous les modes de transport (`src/scene3d/route.js`). Au défilement, chaque véhicule (`vehicles.js`) se transforme en le suivant, dans son propre décor (`settings.js`), et la trace change de hauteur. À la fin, la trace se déplie et devient un pic du graphique des mois, que la phrase à trous fait monter ou descendre.

Ce graphique est une suite de lignes de crête (`src/scene3d/ridge.js`), une par mois. Le mois va de gauche à droite et chaque trajet fait un pic à sa date : la hauteur du pic donne ses kilos, la surface de la crête le total du mois. Le tableau de bord entreprise ne reçoit que des totaux : il montre une seule colline par mois.

La 3D (Three.js) est chargée à part, après le texte. Sans WebGL, une image fixe et des crêtes dessinées à plat prennent sa place. Si l'appareil demande moins de mouvement, le récit passe d'une vue fixe à l'autre.

## Technologies

React 18, React Router 7, Redux Toolkit, Formik et Yup, Tailwind CSS 3, Three.js, Vite 8, Vitest et Testing Library, oxlint.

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
| Essai de saisie de la page d'accueil | Même phrase à trous et même calcul que l'ajout d'un trajet, sans enregistrement |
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
  theme/        couleurs du site, lues par Tailwind et par la 3D
  scene3d/      scènes Three.js : le pays, les véhicules, les décors, les mois, le logo
  data/         trajets d'exemple de l'accueil
  assets/       images fixes de la scène
  test/         fausse couche HTTP et aides pour les tests
```
