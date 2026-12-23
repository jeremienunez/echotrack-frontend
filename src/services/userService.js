// src/services/userService.js
import api from './api';

const userService = {
  // GET /api/users/profile répond l'utilisateur connecté avec ses véhicules et ses trajets.
  async fetchProfile() {
    const { data } = await api.get('/users/profile');
    return data;
  },

  // POST /api/journeys refuse les champs inconnus : l'API ne garde pas le mode de transport.
  async addJourney({ startTime, endTime, distance, duration, emissionsCo2, startLocation, endLocation }) {
    const { data } = await api.post('/journeys', {
      startTime,
      endTime,
      distance,
      duration,
      emissionsCo2,
      startLocation,
      endLocation,
      locationPoints: [],
    });
    return data;
  },

  async removeJourney(id) {
    await api.delete(`/journeys/${id}`);
  },

  // GET /api/admin/stats (ADMIN) répond { users, vehicles, journeys, monthly, topUsers }.
  async fetchStats() {
    const { data } = await api.get('/admin/stats');
    return data;
  },

  // GET /api/admin/users (ADMIN) répond { users, total, page, totalPages }.
  async fetchUsers({ page, limit }) {
    const { data } = await api.get('/admin/users', { params: { page, limit } });
    return data;
  },
};

export default userService;
