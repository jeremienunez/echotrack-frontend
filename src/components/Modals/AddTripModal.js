// src/components/Modals/AddTripModal.js

import React, { useState } from 'react';
import { AlertCircle, ExternalLink } from 'lucide-react';
import TripSentence from '../TripSentence';
import { Input } from '../ui/input';
import { Button } from '../ui/Button';
import { Dialog, DialogFooter } from '../ui/dialog';
import { Alert, AlertDescription } from '../ui/alert';
import { calculateEmissions } from '../../utils/journeys';
import { getDirectionsLink, getEmbedMapUrl } from '../../utils/googleMaps';
import { toFieldValue } from '../../utils/tripPhrase';

const FIELDS = ['origin', 'destination', 'startTime', 'duration', 'distance', 'travelMode'];

// L'heure proposée est celle de maintenant : elle se lit et se corrige avant d'enregistrer.
const toForm = (draft) => ({
  ...Object.fromEntries(FIELDS.map((field) => [field, draft?.[field] ?? ''])),
  startTime: draft?.startTime || toFieldValue(new Date()),
  travelMode: draft?.travelMode ?? 'DRIVING',
});

const TITLE_ID = 'add-trip-title';

// draft : trajet déjà lu dans une phrase, à vérifier avant d'enregistrer.
// onAddTrip reçoit le trajet au format de l'API. Il peut renvoyer une promesse :
// si elle est rejetée avec un texte, ce texte est affiché et la saisie est gardée.
export const AddTripModal = ({ draft, onClose, onAddTrip }) => {
  const [form, setForm] = useState(() => toForm(draft));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const hasRoute = Boolean(form.origin.trim() && form.destination.trim());
  const mapUrl = hasRoute ? getEmbedMapUrl(form) : null;
  const change = (values) => setForm((previous) => ({ ...previous, ...values }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const start = new Date(form.startTime);
    const [distance, duration] = [Number(form.distance), Number(form.duration)];

    setError('');
    setIsSaving(true);
    try {
      await onAddTrip({
        startTime: start.toISOString(),
        endTime: new Date(start.getTime() + duration * 60000).toISOString(),
        distance,
        duration,
        emissionsCo2: calculateEmissions(distance, form.travelMode),
        startLocation: form.origin.trim(),
        endLocation: form.destination.trim(),
      });
      onClose();
    } catch (reason) {
      setError(typeof reason === 'string' ? reason : 'Le trajet n\'a pas pu être enregistré. Veuillez réessayer.');
      setIsSaving(false);
    }
  };

  return (
    <Dialog open onClose={onClose} labelledBy={TITLE_ID} className="max-w-3xl !bg-prune-50">
      <form onSubmit={handleSubmit}>
        <h2 id={TITLE_ID} className="mb-4 text-prune-500">Nouveau trajet</h2>

        <TripSentence id="trip" trip={form} onChange={change} />

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="trip-start" className="mb-2 block text-prune-500">Date et heure de départ</label>
            <Input
              id="trip-start"
              type="datetime-local"
              className="!bg-white"
              value={form.startTime}
              onChange={(event) => change({ startTime: event.target.value })}
              required
            />
          </div>
          <div>
            <label htmlFor="trip-duration" className="mb-2 block text-prune-500">Durée (minutes)</label>
            <Input
              id="trip-duration"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              className="!bg-white"
              value={form.duration}
              onChange={(event) => change({ duration: event.target.value })}
              required
            />
          </div>
        </div>

        {hasRoute && (
          <a
            href={getDirectionsLink(form)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-11 items-center gap-2 underline underline-offset-4"
          >
            Voir la distance et la durée sur Google Maps
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        )}
        {mapUrl && (
          <iframe
            src={mapUrl}
            className="mt-4 aspect-video w-full rounded-3xl"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="Carte de l'itinéraire"
          />
        )}

        {error && (
          <Alert variant="destructive" className="mt-5">
            <AlertCircle className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>Annuler</Button>
          <Button type="submit" className="flex-1 sm:flex-none" disabled={isSaving}>
            {isSaving ? 'Enregistrement...' : 'Enregistrer'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};
