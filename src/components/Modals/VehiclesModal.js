// src/components/Modals/VehiclesModal.js

import React, { useState } from 'react';
import { AlertCircle, Car } from 'lucide-react';
import { Input } from '../ui/input';
import { Button } from '../ui/Button';
import { DeleteButton } from '../ui/DeleteButton';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '../ui/dialog';
import { Alert, AlertDescription } from '../ui/alert';

const EMPTY_FORM = { brand: '', model: '', year: '', licensePlate: '' };

const FIRST_CAR_YEAR = 1886; // même limite que l'API

const TITLE_ID = 'vehicles-title';

const toMessage = (reason) =>
  (typeof reason === 'string' ? reason : 'L\'opération a échoué. Veuillez réessayer.');

// onAdd et onRemove renvoient une promesse, rejetée avec le texte à afficher.
export const VehiclesModal = ({ isOpen, onClose, vehicles, onAdd, onRemove }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleClose = () => {
    setForm(EMPTY_FORM);
    setError('');
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await onAdd({
        brand: form.brand.trim(),
        model: form.model.trim(),
        year: Number(form.year),
        licensePlate: form.licensePlate.trim(),
      });
      setForm(EMPTY_FORM);
    } catch (reason) {
      setError(toMessage(reason));
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemove = async (id) => {
    setError('');
    try {
      await onRemove(id);
    } catch (reason) {
      setError(toMessage(reason));
    }
  };

  return (
    <Dialog open={isOpen} onClose={handleClose} labelledBy={TITLE_ID} className="max-w-2xl">
      <DialogContent className="max-h-[72vh] overflow-y-auto px-1">
        <DialogHeader>
          <DialogTitle id={TITLE_ID}>Mes véhicules</DialogTitle>
          <DialogDescription>Ajoutez les véhicules que vous utilisez, ou retirez ceux que vous n'avez plus.</DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {vehicles.length === 0 ? (
          <p className="py-4 text-sm text-prune-500">Aucun véhicule pour le moment.</p>
        ) : (
          <ul className="space-y-2">
            {vehicles.map((vehicle) => {
              const name = `${vehicle.brand} ${vehicle.model}`;
              return (
                <li key={vehicle.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-prune-50 p-3 pl-4">
                  <Car className="w-5 h-5 text-prune-500" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold break-words">{name}</p>
                    <p className="text-sm text-prune-500">
                      {[vehicle.year, vehicle.licensePlate].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <DeleteButton label={name} onDelete={() => handleRemove(vehicle.id)} />
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={handleSubmit} className="mt-6 border-t border-prune-100 pt-5">
          <h4 className="titre mb-4 text-lg">Ajouter un véhicule</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="vehicle-brand" className="mb-1.5 block text-prune-500">Marque</label>
              <Input id="vehicle-brand" name="brand" value={form.brand} onChange={handleChange} pattern=".*\S.*" required />
            </div>
            <div>
              <label htmlFor="vehicle-model" className="mb-1.5 block text-prune-500">Modèle</label>
              <Input id="vehicle-model" name="model" value={form.model} onChange={handleChange} pattern=".*\S.*" required />
            </div>
            <div>
              <label htmlFor="vehicle-year" className="mb-1.5 block text-prune-500">Année</label>
              <Input
                id="vehicle-year"
                name="year"
                type="number"
                min={FIRST_CAR_YEAR}
                step="1"
                value={form.year}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label htmlFor="vehicle-plate" className="mb-1.5 block text-prune-500">Immatriculation (facultatif)</label>
              <Input id="vehicle-plate" name="licensePlate" value={form.licensePlate} onChange={handleChange} />
            </div>
          </div>
          <Button type="submit" disabled={isSaving} className="mt-4">
            {isSaving ? 'Enregistrement...' : 'Ajouter le véhicule'}
          </Button>
        </form>
      </DialogContent>

      <DialogFooter>
        <Button type="button" variant="secondary" onClick={handleClose}>Fermer</Button>
      </DialogFooter>
    </Dialog>
  );
};
