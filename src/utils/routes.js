// src/utils/routes.js

export const DASHBOARD_UTILISATEUR = '/dashboard-utilisateur';
export const DASHBOARD_ENTREPRISE = '/dashboard-entreprise';

// L'API connaît d'autres rôles qu'USER et ADMIN : seul ADMIN ouvre le tableau de bord entreprise.
export const dashboardPathFor = (role) => (role === 'ADMIN' ? DASHBOARD_ENTREPRISE : DASHBOARD_UTILISATEUR);
