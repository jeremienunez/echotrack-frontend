// src/components/Modals/TripOverviewModal.js

import React from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Button } from '../ui/Button';
import { DeleteButton } from '../ui/DeleteButton';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '../ui/dialog';
import { formatDuration, formatNumber, sortByMostRecent } from '../../utils/journeys';

const TITLE_ID = 'trip-overview-title';

const formatDate = (date) => format(new Date(date), 'd MMMM yyyy, HH:mm', { locale: fr });

// onDeleteTrip est facultatif : sans lui, la liste est en lecture seule.
export const TripOverviewModal = ({ isOpen, onClose, trips, onDeleteTrip }) => (
  <Dialog open={isOpen} onClose={onClose} labelledBy={TITLE_ID} className="max-w-3xl">
    <DialogContent className="max-h-[70vh] overflow-y-auto px-1">
      <DialogHeader>
        <DialogTitle id={TITLE_ID}>Tous mes trajets</DialogTitle>
        <DialogDescription>Du plus récent au plus ancien, avec leurs émissions estimées.</DialogDescription>
      </DialogHeader>

      {trips.length === 0 ? (
        <p className="py-8 text-center text-sm text-prune-500">Aucun trajet enregistré.</p>
      ) : (
        <ul className="divide-y divide-prune-100">
          {sortByMostRecent(trips).map((trip) => (
            <li key={trip.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <div className="min-w-0 flex-1">
                <p className="break-words font-medium">{trip.startLocation} – {trip.endLocation}</p>
                <p className="text-sm text-prune-500">
                  {formatDate(trip.startTime)} · {formatNumber(trip.distance)} km · {formatDuration(trip.duration)}
                </p>
              </div>
              <p className="whitespace-nowrap text-sm font-semibold">{formatNumber(trip.emissionsCo2)} kg CO₂</p>
              {onDeleteTrip && (
                <DeleteButton
                  label={`le trajet ${trip.startLocation} – ${trip.endLocation}`}
                  onDelete={() => onDeleteTrip(trip.id)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </DialogContent>
    <DialogFooter>
      <Button type="button" variant="secondary" onClick={onClose}>Fermer</Button>
    </DialogFooter>
  </Dialog>
);
