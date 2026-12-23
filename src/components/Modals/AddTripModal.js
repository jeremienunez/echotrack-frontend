// src/components/Modals/AddTripModal.js

import React, { useState } from 'react';
import { AlertCircle, Bike, Bus, Car, Footprints, Plane, TrainFront } from 'lucide-react';
import TripEstimate from '../TripEstimate';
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
import { calculateEmissions, TRAVEL_MODES } from '../../utils/journeys';
import { getEmbedMapUrl } from '../../utils/googleMaps';

const EMPTY_FORM = {
  origin: '',
  destination: '',
  startTime: '',
  duration: '',
  distance: '',
  travelMode: 'DRIVING',
};

const MODE_ICONS = {
  DRIVING: Car, TRANSIT: Bus, WALKING: Footprints, BICYCLING: Bike, TRAIN: TrainFront, PLANE: Plane,
};

const toForm = (draft) => (
  draft ? Object.fromEntries(Object.keys(EMPTY_FORM).map((key) => [key, draft[key]])) : EMPTY_FORM
);

const TITLE_ID = 'add-trip-title';

// draft : trajet déjà lu dans une phrase, à vérifier avant d'enregistrer.
// onAddTrip reçoit le trajet au format de l'API. Il peut renvoyer une promesse :
// si elle est rejetée avec un texte, ce texte est affiché et la saisie est gardée.
export const AddTripModal = ({ isOpen, draft, onClose, onAddTrip }) => {
  const [form, setForm] = useState(() => toForm(draft));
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
        <DialogContent className="max-h-[72vh] overflow-y-auto px-1">
          <DialogHeader>
            <DialogTitle id={TITLE_ID}>Ajouter un trajet</DialogTitle>
            <DialogDescription>
              {draft
                ? 'Voici ce que nous avons compris. Complétez et corrigez avant d\'enregistrer.'
                : 'L\'estimation de CO₂ s\'affiche dès que la distance est remplie.'}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="trip-origin" className="mb-1.5 block font-semibold">Départ</label>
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
              <label htmlFor="trip-destination" className="mb-1.5 block font-semibold">Arrivée</label>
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
              <label htmlFor="trip-start" className="mb-1.5 block font-semibold">Date et heure de départ</label>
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
              <label htmlFor="trip-duration" className="mb-1.5 block font-semibold">Durée (minutes)</label>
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
              <label htmlFor="trip-distance" className="mb-1.5 block font-semibold">Distance (km)</label>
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
            <fieldset className="md:col-span-2">
              <legend className="mb-1.5 font-semibold">Mode de transport</legend>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {TRAVEL_MODES.map(({ value, label }) => {
                  const Icon = MODE_ICONS[value];
                  return (
                    <label
                      key={value}
                      className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-prune-100 px-1 py-2 text-center text-sm font-semibold leading-tight transition-colors hover:border-prune-300 has-[:checked]:border-prune-900 has-[:checked]:bg-citron-400 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-citron-400"
                    >
                      <input
                        type="radio"
                        name="travelMode"
                        value={value}
                        checked={form.travelMode === value}
                        onChange={handleChange}
                        className="sr-only"
                      />
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      {label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {emissions !== null && <TripEstimate distance={distance} emissions={emissions} />}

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
