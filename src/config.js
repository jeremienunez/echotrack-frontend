// src/config.js

// Adresse de l'API, sans « /api » ni « / » final. Elle se règle avec REACT_APP_API_BASE_URL (voir .env.example).
export const API_BASE_URL = (process.env.REACT_APP_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
