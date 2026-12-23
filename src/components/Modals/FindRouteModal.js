// src/components/Modals/FindRouteModal.js

import React, { useState } from 'react';
import { ExternalLink, Leaf } from 'lucide-react';
import { Input } from '../ui/input';
import { Button } from '../ui/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { calculateEmissions, formatNumber, TRAVEL_MODES } from '../../utils/journeys';
import { getDirectionsLink, getEmbedMapUrl } from '../../utils/googleMaps';

const EMPTY_FORM = { origin: '', destination: '', distance: '', travelMode: 'DRIVING' };

const TITLE_ID = 'find-route-title';

export const FindRouteModal = ({ isOpen, onClose }) => {
  const [form, setForm] = useState(EMPTY_FORM);

  const hasRoute = Boolean(form.origin.trim() && form.destination.trim());
  const mapUrl = hasRoute ? getEmbedMapUrl(form) : null;
  const distance = Number(form.distance);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleClose = () => {
    setForm(EMPTY_FORM);
    onClose();
  };

  return (
    <Dialog open={isOpen} onClose={handleClose} labelledBy={TITLE_ID} className="max-w-3xl">
      <DialogContent className="max-h-[80vh] overflow-y-auto px-1">
        <DialogHeader>
          <DialogTitle id={TITLE_ID} className="text-2xl font-bold">Trouver un Itinéraire</DialogTitle>
          <DialogDescription>
            Saisissez votre départ et votre arrivée pour ouvrir l'itinéraire, puis la distance pour estimer les émissions de CO₂.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="route-origin" className="block text-sm font-medium mb-1">Départ</label>
            <Input
              id="route-origin"
              name="origin"
              value={form.origin}
              onChange={handleChange}
              placeholder="Adresse de départ"
            />
          </div>
          <div>
            <label htmlFor="route-destination" className="block text-sm font-medium mb-1">Destination</label>
            <Input
              id="route-destination"
              name="destination"
              value={form.destination}
              onChange={handleChange}
              placeholder="Adresse d'arrivée"
            />
          </div>
          <div>
            <label htmlFor="route-mode" className="block text-sm font-medium mb-1">Mode de Transport</label>
            <select
              id="route-mode"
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
          <div>
            <label htmlFor="route-distance" className="block text-sm font-medium mb-1">Distance (km, facultatif)</label>
            <Input
              id="route-distance"
              name="distance"
              type="number"
              min="0"
              step="0.1"
              value={form.distance}
              onChange={handleChange}
            />
          </div>
        </div>

        {distance > 0 && (
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2">
              <Leaf className="w-5 h-5 text-orange-600" />
              <span className="text-sm font-medium">Émissions estimées</span>
            </div>
            <p className="mt-1 text-2xl font-bold">
              {formatNumber(calculateEmissions(distance, form.travelMode))} kg CO₂
            </p>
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

        {hasRoute && (
          <a
            href={getDirectionsLink(form)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-green-700 hover:underline"
          >
            <ExternalLink className="w-4 h-4" />
            Ouvrir l'itinéraire dans Google Maps
          </a>
        )}
      </DialogContent>

      <DialogFooter>
        <Button type="button" variant="secondary" onClick={handleClose}>
          Fermer
        </Button>
      </DialogFooter>
    </Dialog>
  );
};
