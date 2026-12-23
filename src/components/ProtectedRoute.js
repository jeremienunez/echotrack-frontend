// src/components/ProtectedRoute.js
import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { selectUser } from '../slices/authSlice';
import { dashboardPathFor } from '../utils/routes';

const ProtectedRoute = ({ children, requiredRole }) => {
  const user = useSelector(selectUser);

  if (!user) {
    return <Navigate to="/connexion" replace />;
  }

  // Chaque rôle n'a accès qu'à son tableau de bord.
  const dashboardPath = dashboardPathFor(user.role);
  if (dashboardPath !== dashboardPathFor(requiredRole)) {
    return <Navigate to={dashboardPath} replace />;
  }

  return children;
};

export default ProtectedRoute;
