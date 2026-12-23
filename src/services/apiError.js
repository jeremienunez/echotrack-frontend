// src/services/apiError.js

// L'API renvoie soit un texte, soit une liste de { field, message } quand la validation échoue.
const readApiMessage = (message) => {
  if (Array.isArray(message)) {
    return message
      .map((item) => (typeof item === 'string' ? item : item?.message))
      .filter(Boolean)
      .join(' ');
  }
  return typeof message === 'string' ? message : '';
};

export const getApiErrorMessage = (error, fallback = 'Une erreur est survenue. Veuillez réessayer.') => {
  if (error?.response) {
    // Réponse de l'API quand la route n'existe pas : « Cannot POST /api/... ».
    if (error.response.status === 404 && /^Cannot [A-Z]+ \//.test(error.response.data?.message)) {
      return 'Cette fonction n\'est pas encore disponible sur le serveur.';
    }
    // Le garde de l'API répond « Forbidden resource », en anglais.
    if (error.response.status === 403) {
      return 'Vous n\'avez pas les droits nécessaires pour cette action.';
    }
    // Une panne du serveur répond « Internal server error » : notre texte dit mieux ce qui a échoué.
    if (error.response.status >= 500) return fallback;
    return readApiMessage(error.response.data?.message) || fallback;
  }
  if (error?.request) {
    return 'Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.';
  }
  return fallback;
};
