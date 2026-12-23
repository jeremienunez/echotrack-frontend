import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';

// Suppression en deux temps : le premier clic demande confirmation, le second supprime.
export const DeleteButton = ({ label, onDelete }) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    setIsDeleting(true);
    try {
      await onDelete();
    } finally {
      setIsDeleting(false);
      setIsConfirming(false);
    }
  };

  if (!isConfirming) {
    return (
      <button
        type="button"
        aria-label={`Supprimer ${label}`}
        className="grid h-11 w-11 place-items-center rounded-full text-prune-500 hover:bg-prune-100 hover:text-prune-900"
        onClick={() => setIsConfirming(true)}
      >
        <Trash2 className="h-5 w-5" aria-hidden="true" />
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <button
        type="button"
        aria-label={`Confirmer la suppression de ${label}`}
        className="min-h-11 px-3 rounded-full bg-prune-900 text-white font-semibold hover:bg-prune-700 disabled:opacity-50"
        disabled={isDeleting}
        onClick={handleConfirm}
      >
        {isDeleting ? 'Suppression...' : 'Confirmer'}
      </button>
      <button
        type="button"
        className="min-h-11 px-3 rounded-full bg-prune-100 text-prune-900 font-semibold hover:bg-prune-200 disabled:opacity-50"
        disabled={isDeleting}
        onClick={() => setIsConfirming(false)}
      >
        Annuler
      </button>
    </span>
  );
};
