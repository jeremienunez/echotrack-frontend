// src/components/PublicRoute.js
import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { selectUser } from '../slices/authSlice';
import { dashboardPathFor } from '../utils/routes';

// Un utilisateur connecté est envoyé vers son tableau de bord.
const PublicRoute = ({ children }) => {
  const user = useSelector(selectUser);

  if (user) {
    return <Navigate to={dashboardPathFor(user.role)} replace />;
  }

  return children;
};

export default PublicRoute;
