// src/store.js
import { configureStore } from '@reduxjs/toolkit';
import authReducer, { selectSession, sessionExpired } from './slices/authSlice';
import userReducer from './slices/userSlice'; // Importez le userReducer
import adminReducer from './slices/adminSlice';
import { setupApiInterceptors } from './services/api';

const store = configureStore({
  reducer: {
    auth: authReducer,
    user: userReducer, // Ajoutez le userReducer ici
    admin: adminReducer,
    // Ajoutez d'autres reducers ici si nécessaire
  },
});

setupApiInterceptors({
  getToken: () => selectSession(store.getState())?.token,
  onUnauthorized: () => store.dispatch(sessionExpired()),
});

export default store;
