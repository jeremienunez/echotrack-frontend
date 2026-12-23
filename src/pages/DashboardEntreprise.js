// src/pages/DashboardEntreprise.js
import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import DashboardEntrepriseView from '../components/DashboardEntreprise';
import { fetchUsers, selectAdminUsers } from '../slices/adminSlice';
import { logout, selectUser } from '../slices/authSlice';
import { getDisplayName } from '../utils/userDisplay';

const ROLE_LABELS = {
  ADMIN: 'Admin',
  BUSINESS_ADMIN: 'Admin entreprise',
  USER: 'Utilisateur',
};

const toRow = (user) => ({
  id: user.id,
  name: getDisplayName(user),
  email: user.email,
  role: ROLE_LABELS[user.role] ?? user.role,
  status: user.isActive ? 'Actif' : 'Inactif',
});

// Seule la section Utilisateurs a une route dans l'API ; les autres sont signalées comme des exemples.
const DashboardEntreprise = () => {
  const dispatch = useDispatch();
  const sessionUser = useSelector(selectUser);
  const { users, total, page, totalPages, loading, error } = useSelector(selectAdminUsers);

  useEffect(() => {
    dispatch(fetchUsers(1));
  }, [dispatch]);

  return (
    <DashboardEntrepriseView
      user={sessionUser}
      onLogout={() => dispatch(logout())}
      initialSection="users"
      usersList={{
        rows: users?.map(toRow) ?? null,
        total,
        page,
        totalPages,
        loading,
        error,
        onPageChange: (nextPage) => dispatch(fetchUsers(nextPage)),
      }}
    />
  );
};

export default DashboardEntreprise;
