import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';

import Connexion from './pages/Connexion';
import Inscription from './pages/Inscription';
import DashboardUtilisateur from './pages/DashboardUtilisateur';
import DashboardEntreprise from './pages/DashboardEntreprise';
import HomePage from './pages/HomePage';
import NotFound from './pages/NotFound';

import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import { DASHBOARD_ENTREPRISE, DASHBOARD_UTILISATEUR } from './utils/routes';

import 'react-toastify/dist/ReactToastify.css';

const App = () => (
  <Router>
    <ToastContainer position="bottom-center" autoClose={3000} newestOnTop closeOnClick />

    <Routes>
      {/* Routes publiques */}
      <Route path="/" element={<PublicRoute><HomePage /></PublicRoute>} />
      <Route path="/connexion" element={<PublicRoute><Connexion /></PublicRoute>} />
      <Route path="/inscription" element={<PublicRoute><Inscription /></PublicRoute>} />

      {/* Routes protégées */}
      <Route
        path={DASHBOARD_UTILISATEUR}
        element={<ProtectedRoute requiredRole="USER"><DashboardUtilisateur /></ProtectedRoute>}
      />
      <Route
        path={DASHBOARD_ENTREPRISE}
        element={<ProtectedRoute requiredRole="ADMIN"><DashboardEntreprise /></ProtectedRoute>}
      />

      {/* Adresse inconnue */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  </Router>
);

export default App;
