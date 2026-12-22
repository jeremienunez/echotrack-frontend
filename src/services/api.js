// src/services/api.js
import axios from 'axios';
import { API_BASE_URL } from '../config';

// Créez une instance Axios avec l'URL de base actuelle
const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Relie l'API à l'état de l'application : le jeton part avec chaque requête, et un refus (401)
// sur une requête authentifiée signale que la session n'est plus valable.
export const setupApiInterceptors = ({ getToken, onUnauthorized }) => {
  api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401 && error.config?.headers?.Authorization) {
        onUnauthorized();
      }
      return Promise.reject(error);
    }
  );
};

export default api;
