// src/pages/DashboardUtilisateur.js

import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { 
  LineChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, Line 
} from 'recharts';
import { 
  AlertCircle, Bell, ChevronDown, Settings, LogOut, Car, Leaf, Target, 
  Calendar, PlusCircle, Map, History, Search, Train
} from 'lucide-react';
import { AddTripModal } from '../components/Modals/AddTripModal';
import { FindRouteModal } from '../components/Modals/FindRouteModal';
import { TripOverviewModal } from '../components/Modals/TripOverviewModal';
import { VehiclesModal } from '../components/Modals/VehiclesModal';
import Chatbot from '../components/Chatbot';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Button } from '../components/ui/Button';
import { logout, selectUser } from '../slices/authSlice';
import {
  addJourney, addVehicle, fetchUserData, removeJourney, removeVehicle,
  selectUserData, selectUserError, selectUserLoading
} from '../slices/userSlice';
import {
  countThisMonth, emissionsByMonth, formatNumber, monthlyReduction, sortByMostRecent, totalEmissions
} from '../utils/journeys';
import { formatDate } from '../components/ui/utils';
import { getDisplayName, getInitials } from '../utils/userDisplay';

const NOT_AVAILABLE = 'Pas encore disponible';

const formatReduction = (reduction) => (reduction === null ? 'N/A' : `${formatNumber(reduction)} %`);

const DashboardUtilisateur = () => {
  const dispatch = useDispatch();
  const sessionUser = useSelector(selectUser);
  const profile = useSelector(selectUserData);
  const loading = useSelector(selectUserLoading);
  const error = useSelector(selectUserError);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showAddTripModal, setShowAddTripModal] = useState(false);
  const [showFindRouteModal, setShowFindRouteModal] = useState(false);
  const [showTripOverviewModal, setShowTripOverviewModal] = useState(false);
  const [showVehiclesModal, setShowVehiclesModal] = useState(false);

  useEffect(() => {
    dispatch(fetchUserData());
  }, [dispatch]);

  const user = profile ?? sessionUser;
  const journeys = useMemo(() => sortByMostRecent(profile?.journeys ?? []), [profile]);
  const monthlyEmissions = useMemo(() => emissionsByMonth(journeys), [journeys]);

  // Tant que les données ne sont pas là, on n'affiche pas de zéro trompeur.
  const statValue = (getValue) => (profile ? getValue() : '—');

  const statisticsData = [
    {
      id: 1,
      icon: <Car className="w-6 h-6 text-blue-600" />,
      bgColor: 'bg-blue-50',
      label: 'Mes Véhicules',
      value: statValue(() => profile.vehicles.length)
    },
    {
      id: 2,
      icon: <Train className="w-6 h-6 text-green-600" />,
      bgColor: 'bg-green-50',
      label: 'Trajets ce mois',
      value: statValue(() => countThisMonth(journeys))
    },
    {
      id: 3,
      icon: <Leaf className="w-6 h-6 text-orange-600" />,
      bgColor: 'bg-orange-50',
      label: 'Émissions Totales',
      value: statValue(() => `${formatNumber(totalEmissions(journeys))} kg`)
    },
    {
      id: 4,
      icon: <Target className="w-6 h-6 text-purple-600" />,
      bgColor: 'bg-purple-50',
      label: 'Réduction sur un mois',
      value: statValue(() => formatReduction(monthlyReduction(journeys)))
    }
  ];

  let emptyMessage = 'Chargement de vos trajets...';
  if (profile) emptyMessage = 'Aucun trajet pour le moment. Ajoutez votre premier trajet.';
  else if (error) emptyMessage = 'Trajets indisponibles.';

  const handleAddTrip = async (journey) => {
    await dispatch(addJourney(journey)).unwrap();
    toast.success('Trajet enregistré.');
  };

  const handleDeleteTrip = async (id) => {
    try {
      await dispatch(removeJourney(id)).unwrap();
      toast.success('Trajet supprimé.');
    } catch (reason) {
      toast.error(reason);
    }
  };

  const navigationMenu = (
    <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 border-t pt-4">
      <button 
        onClick={() => setShowAddTripModal(true)}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <PlusCircle className="w-4 h-4" />
        Ajouter un Trajet
      </button>
      <button 
        onClick={() => setShowFindRouteModal(true)}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <Map className="w-4 h-4" />
        Trouver Itinéraire
      </button>
      <button 
        onClick={() => setShowTripOverviewModal(true)}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <History className="w-4 h-4" />
        Vue d'Ensemble des Trajets
      </button>
      <button 
        onClick={() => setShowVehiclesModal(true)}
        disabled={!profile}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Car className="w-4 h-4" />
        Gérer Mes Véhicules
      </button>
      <button
        disabled
        title={NOT_AVAILABLE}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Settings className="w-4 h-4" />
        Paramètres
      </button>
    </nav>
  );

  return (
    <div className="min-h-screen bg-gray-100 relative">
      <header className="bg-white border-b">
        <div className="max-w-8xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Leaf className="w-8 h-8 text-green-600" />
              <span className="text-2xl font-bold">EchoTrack</span>
            </div>
            
            <div className="flex items-center gap-4">
              <button
                disabled
                title={NOT_AVAILABLE}
                className="p-2 rounded-full disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5 text-gray-600" />
              </button>
              
              <div className="relative">
                <button 
                  onClick={() => setIsProfileOpen(!isProfileOpen)} 
                  className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded-lg"
                  aria-label="Mon compte"
                  aria-expanded={isProfileOpen}
                >
                  <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-medium">{getInitials(user)}</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-600" />
                </button>
                
                {isProfileOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg z-10">
                    <div className="p-4 border-b">
                      <p className="text-sm font-medium break-words">{getDisplayName(user)}</p>
                      <p className="text-sm text-gray-500 break-words">{user?.email}</p>
                    </div>
                    <div className="py-1">
                      <button 
                        onClick={() => dispatch(logout())}
                        className="flex w-full items-center px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                      >
                        <LogOut className="mr-3 h-4 w-4 text-red-600" />
                        Se Déconnecter
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          {navigationMenu}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8" aria-busy={loading}>
        {error && (
          <Alert variant="destructive" className="mb-8 flex-wrap">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <AlertDescription>{error}</AlertDescription>
            <Button variant="secondary" className="ml-auto" onClick={() => dispatch(fetchUserData())}>
              Réessayer
            </Button>
          </Alert>
        )}

        <div className="grid grid-cols-2 gap-4 mb-8">
          <button
            onClick={() => setShowAddTripModal(true)}
            className="h-24 flex flex-col items-center justify-center gap-2 bg-white rounded-xl shadow-sm hover:bg-gray-50 transition-colors"
          >
            <PlusCircle className="w-6 h-6 text-green-600" />
            <span className="text-sm font-medium">Ajouter un trajet</span>
          </button>
          <button
            onClick={() => setShowFindRouteModal(true)}
            className="h-24 flex flex-col items-center justify-center gap-2 bg-white rounded-xl shadow-sm hover:bg-gray-50 transition-colors"
          >
            <Search className="w-6 h-6 text-green-600" />
            <span className="text-sm font-medium">Trouver un itinéraire</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          {statisticsData.map((stat) => (
            <div key={stat.id} className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  {stat.icon}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-6">Émissions Mensuelles</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyEmissions}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => `${formatNumber(value)} kg CO₂`} />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="emissions" 
                    stroke="#16a34a" 
                    strokeWidth={2}
                    name="Émissions CO₂ (kg)" 
                    dot={{ fill: '#16a34a' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-6">Derniers Trajets</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full table-auto">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">Date</th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">Trajet</th>
                    <th className="px-4 py-2 text-right text-sm font-medium text-gray-500">Distance</th>
                    <th className="px-4 py-2 text-right text-sm font-medium text-gray-500">Émissions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {journeys.slice(0, 5).map((journey) => (
                    <tr key={journey.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-900">
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <Calendar className="w-4 h-4 text-gray-500" />
                          {formatDate(journey.startTime)}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-900">
                        {journey.startLocation} → {journey.endLocation}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-900 text-right whitespace-nowrap">
                        {formatNumber(journey.distance)} km
                      </td>
                      <td className="px-4 py-2 text-right">
                        <span className="inline-flex px-2 py-1 bg-green-100 text-green-700 rounded text-sm font-medium whitespace-nowrap">
                          {formatNumber(journey.emissionsCo2)} kg
                        </span>
                      </td>
                    </tr>
                  ))}
                  {journeys.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-4 py-6 text-center text-sm text-gray-500">
                        {emptyMessage}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {journeys.length > 0 && (
              <button 
                className="w-full mt-4 py-2 text-sm font-medium text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                onClick={() => setShowTripOverviewModal(true)}
              >
                Voir tous les trajets
              </button>
            )}
          </div>
        </div>
      </main>

      <AddTripModal
        isOpen={showAddTripModal}
        onClose={() => setShowAddTripModal(false)}
        onAddTrip={handleAddTrip}
      />

      <FindRouteModal
        isOpen={showFindRouteModal}
        onClose={() => setShowFindRouteModal(false)}
      />

      <TripOverviewModal
        isOpen={showTripOverviewModal}
        onClose={() => setShowTripOverviewModal(false)}
        trips={journeys}
        onDeleteTrip={handleDeleteTrip}
      />

      <VehiclesModal
        isOpen={showVehiclesModal}
        onClose={() => setShowVehiclesModal(false)}
        vehicles={profile?.vehicles ?? []}
        onAdd={(vehicle) => dispatch(addVehicle(vehicle)).unwrap()}
        onRemove={(id) => dispatch(removeVehicle(id)).unwrap()}
      />

      <Chatbot />
    </div>
  );
};

export default DashboardUtilisateur;
