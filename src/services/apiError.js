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
    return readApiMessage(error.response.data?.message) || fallback;
  }
  if (error?.request) {
    return 'Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.';
  }
  return fallback;
};
