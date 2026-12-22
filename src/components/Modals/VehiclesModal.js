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
      <DialogContent className="max-h-[80vh] overflow-y-auto px-1">
        <DialogHeader>
          <DialogTitle id={TITLE_ID} className="text-2xl font-bold">Mes Véhicules</DialogTitle>
          <DialogDescription>Ajoutez les véhicules que vous utilisez, ou retirez ceux que vous n'avez plus.</DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {vehicles.length === 0 ? (
          <p className="py-4 text-sm text-gray-500">Aucun véhicule pour le moment.</p>
        ) : (
          <ul className="space-y-2">
            {vehicles.map((vehicle) => {
              const name = `${vehicle.brand} ${vehicle.model}`;
              return (
                <li key={vehicle.id} className="flex flex-wrap items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Car className="w-5 h-5 text-gray-600" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium break-words">{name}</p>
                    <p className="text-sm text-gray-500">
                      {[vehicle.year, vehicle.licensePlate].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <DeleteButton label={name} onDelete={() => handleRemove(vehicle.id)} />
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={handleSubmit} className="mt-6 border-t pt-4">
          <h4 className="mb-4 font-medium">Ajouter un véhicule</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vehicle-brand" className="block text-sm font-medium mb-1">Marque</label>
              <Input id="vehicle-brand" name="brand" value={form.brand} onChange={handleChange} pattern=".*\S.*" required />
            </div>
            <div>
              <label htmlFor="vehicle-model" className="block text-sm font-medium mb-1">Modèle</label>
              <Input id="vehicle-model" name="model" value={form.model} onChange={handleChange} pattern=".*\S.*" required />
            </div>
            <div>
              <label htmlFor="vehicle-year" className="block text-sm font-medium mb-1">Année</label>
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
              <label htmlFor="vehicle-plate" className="block text-sm font-medium mb-1">Immatriculation (facultatif)</label>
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
