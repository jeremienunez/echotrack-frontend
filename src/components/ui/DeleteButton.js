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
        className="p-2 rounded-lg text-red-600 hover:bg-red-50"
        onClick={() => setIsConfirming(true)}
      >
        <Trash2 className="w-4 h-4" />
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <button
        type="button"
        aria-label={`Confirmer la suppression de ${label}`}
        className="px-3 py-1 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
        disabled={isDeleting}
        onClick={handleConfirm}
      >
        {isDeleting ? 'Suppression...' : 'Confirmer'}
      </button>
      <button
        type="button"
        className="px-3 py-1 rounded-lg bg-gray-100 text-gray-900 hover:bg-gray-200 disabled:opacity-50"
        disabled={isDeleting}
        onClick={() => setIsConfirming(false)}
      >
        Annuler
      </button>
    </span>
  );
};
