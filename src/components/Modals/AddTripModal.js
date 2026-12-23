// src/components/Modals/AddTripModal.js

import React, { useState } from 'react';
import { Leaf, AlertCircle } from 'lucide-react';
import { Input } from '../ui/input';
import { Button } from '../ui/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Alert, AlertDescription } from '../ui/alert';
import { calculateEmissions, formatNumber, TRAVEL_MODES } from '../../utils/journeys';
import { getEmbedMapUrl } from '../../utils/googleMaps';

const EMPTY_FORM = {
  origin: '',
  destination: '',
  startTime: '',
  duration: '',
  distance: '',
  travelMode: 'DRIVING',
};

const TITLE_ID = 'add-trip-title';

// onAddTrip reçoit le trajet au format de l'API. Il peut renvoyer une promesse :
// si elle est rejetée avec un texte, ce texte est affiché et la saisie est gardée.
export const AddTripModal = ({ isOpen, onClose, onAddTrip }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const distance = Number(form.distance);
  const duration = Number(form.duration);
  const emissions = distance > 0 ? calculateEmissions(distance, form.travelMode) : null;
  const mapUrl = getEmbedMapUrl(form);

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
    const start = new Date(form.startTime);

    setError('');
    setIsSaving(true);
    try {
      await onAddTrip({
        startTime: start.toISOString(),
        endTime: new Date(start.getTime() + duration * 60000).toISOString(),
        distance,
        duration,
        emissionsCo2: emissions,
        startLocation: form.origin.trim(),
        endLocation: form.destination.trim(),
      });
      handleClose();
    } catch (reason) {
      setError(typeof reason === 'string' ? reason : 'Le trajet n\'a pas pu être enregistré. Veuillez réessayer.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onClose={handleClose} labelledBy={TITLE_ID} className="max-w-3xl">
      <form onSubmit={handleSubmit}>
        <DialogContent className="max-h-[80vh] overflow-y-auto px-1">
          <DialogHeader>
            <DialogTitle id={TITLE_ID} className="text-2xl font-bold">Ajouter un Trajet</DialogTitle>
            <DialogDescription>
              Remplissez les informations ci-dessous pour ajouter un trajet et calculer son impact environnemental.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trip-origin" className="block text-sm font-medium mb-1">Départ</label>
              <Input
                id="trip-origin"
                name="origin"
                value={form.origin}
                onChange={handleChange}
                placeholder="Adresse de départ"
                pattern=".*\S.*"
                maxLength={255}
                required
              />
            </div>
            <div>
              <label htmlFor="trip-destination" className="block text-sm font-medium mb-1">Arrivée</label>
              <Input
                id="trip-destination"
                name="destination"
                value={form.destination}
                onChange={handleChange}
                placeholder="Adresse d'arrivée"
                pattern=".*\S.*"
                maxLength={255}
                required
              />
            </div>
            <div>
              <label htmlFor="trip-start" className="block text-sm font-medium mb-1">Date et heure de départ</label>
              <Input
                id="trip-start"
                name="startTime"
                type="datetime-local"
                value={form.startTime}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label htmlFor="trip-duration" className="block text-sm font-medium mb-1">Durée (minutes)</label>
              <Input
                id="trip-duration"
                name="duration"
                type="number"
                min="1"
                step="1"
                value={form.duration}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label htmlFor="trip-distance" className="block text-sm font-medium mb-1">Distance (km)</label>
              <Input
                id="trip-distance"
                name="distance"
                type="number"
                min="0.1"
                step="0.1"
                value={form.distance}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label htmlFor="trip-mode" className="block text-sm font-medium mb-1">Mode de Transport</label>
              <select
                id="trip-mode"
                name="travelMode"
                value={form.travelMode}
                onChange={handleChange}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                {TRAVEL_MODES.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {emissions !== null && (
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2">
                <Leaf className="w-5 h-5 text-orange-600" />
                <span className="text-sm font-medium">Émissions estimées</span>
              </div>
              <p className="mt-1 text-2xl font-bold">{formatNumber(emissions)} kg CO₂</p>
            </div>
          )}

          {mapUrl && (
            <iframe
              src={mapUrl}
              className="mt-6 aspect-video w-full rounded-lg border"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Carte de l'itinéraire"
            />
          )}
        </DialogContent>

        <DialogFooter className="gap-4">
          <Button type="button" variant="secondary" onClick={handleClose}>
            Annuler
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? 'Enregistrement...' : 'Ajouter le trajet'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};
