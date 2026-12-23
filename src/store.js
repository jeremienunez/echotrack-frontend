// src/store.js
import { configureStore } from '@reduxjs/toolkit';
import authReducer, { selectSession, sessionExpired } from './slices/authSlice';
import userReducer from './slices/userSlice'; // Importez le userReducer
import { setupApiInterceptors } from './services/api';

const store = configureStore({
  reducer: {
    auth: authReducer,
    user: userReducer, // Ajoutez le userReducer ici
    // Ajoutez d'autres reducers ici si nécessaire
  },
});

setupApiInterceptors({
  getToken: () => selectSession(store.getState())?.token,
  onUnauthorized: () => store.dispatch(sessionExpired()),
});

export default store;
