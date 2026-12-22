// src/components/Modals/TripOverviewModal.js

import React from 'react';
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Button,
  IconButton,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper
} from '@mui/material';
import { X } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { DeleteButton } from '../ui/DeleteButton';
import { formatDuration, formatNumber, sortByMostRecent } from '../../utils/journeys';

// onDeleteTrip est facultatif : sans lui, la liste est en lecture seule.
export const TripOverviewModal = ({ isOpen, onClose, trips, onDeleteTrip }) => {
  const headers = ['Départ', 'Arrivée', 'Distance', 'Durée', 'Émissions', 'Date'];
  if (onDeleteTrip) headers.push('Actions');

  // Fonction pour formater la date en français
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return format(date, 'dd MMMM yyyy, HH:mm', { locale: fr });
  };

  return (
    <Dialog open={isOpen} onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle>
        Vue d'Ensemble des Trajets
        <IconButton
          aria-label="Fermer"
          onClick={onClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: (theme) => theme.palette.grey[500],
          }}
        >
          <X />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="h6" gutterBottom>
          Consultez la liste de tous vos trajets enregistrés, avec leurs détails et leur impact environnemental.
        </Typography>

        {trips.length === 0 ? (
          <Typography variant="body1" align="center" color="textSecondary" sx={{ mt: 4 }}>
            Aucun trajet enregistré pour le moment.
          </Typography>
        ) : (
          <TableContainer component={Paper} sx={{ mt: 2 }}>
            <Table>
              <TableHead>
                <TableRow>
                  {headers.map((header) => (
                    <TableCell key={header} align="left" sx={{ fontWeight: 'bold' }}>
                      {header}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {sortByMostRecent(trips).map((trip) => (
                  <TableRow key={trip.id} hover>
                    <TableCell>{trip.startLocation}</TableCell>
                    <TableCell>{trip.endLocation}</TableCell>
                    <TableCell>{formatNumber(trip.distance)} km</TableCell>
                    <TableCell>{formatDuration(trip.duration)}</TableCell>
                    <TableCell>{formatNumber(trip.emissionsCo2)} kg CO₂</TableCell>
                    <TableCell>{formatDate(trip.startTime)}</TableCell>
                    {onDeleteTrip && (
                      <TableCell>
                        <DeleteButton
                          label={`le trajet ${trip.startLocation} – ${trip.endLocation}`}
                          onDelete={() => onDeleteTrip(trip.id)}
                        />
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="outlined" color="primary">
          Fermer
        </Button>
      </DialogActions>
    </Dialog>
  );
};
