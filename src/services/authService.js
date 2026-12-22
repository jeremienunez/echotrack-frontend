// src/services/authService.js
import api from './api';
import { createSession } from './session';

const authService = {
  // POST /api/auth/login répond { accessToken, expiresIn }.
  async login({ email, password }) {
    const { data } = await api.post('/auth/login', { email, password });
    return createSession(data.accessToken);
  },

  // POST /api/auth/register répond { statusCode, message, data: utilisateur }, sans jeton :
  // l'utilisateur doit ensuite se connecter.
  async register(userData) {
    const { data } = await api.post('/auth/register', userData);
    return data.data;
  },
};

export default authService;
