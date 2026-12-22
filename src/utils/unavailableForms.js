import { toast } from 'react-toastify';

// L'API n'a pas encore de route pour ces deux formulaires : on le dit au lieu d'annoncer un envoi.
export const handleContactSubmit = (event) => {
  event.preventDefault();
  toast.info("L'envoi de messages n'est pas encore disponible : votre message n'a pas été transmis.");
};

export const handleNewsletterSubmit = (event) => {
  event.preventDefault();
  toast.info("La newsletter n'est pas encore disponible : votre adresse n'a pas été enregistrée.");
};
