// src/slices/authSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import authService from '../services/authService';
import { getApiErrorMessage } from '../services/apiError';
import { clearSession, loadSession, saveSession } from '../services/session';

const createInitialState = () => ({
  user: loadSession(),
  loading: false,
  error: null,
  notice: null,
});

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, thunkAPI) => {
    try {
      const session = await authService.login(credentials);
      if (!session) {
        return thunkAPI.rejectWithValue('Réponse du serveur invalide. Veuillez réessayer.');
      }
      saveSession(session);
      return session;
    } catch (error) {
      return thunkAPI.rejectWithValue(getApiErrorMessage(error, 'Erreur lors de la connexion. Veuillez réessayer.'));
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (userData, thunkAPI) => {
    try {
      return await authService.register(userData);
    } catch (error) {
      return thunkAPI.rejectWithValue(getApiErrorMessage(error, 'Erreur lors de l\'inscription. Veuillez réessayer.'));
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState: createInitialState,
  reducers: {
    logout: (state) => {
      clearSession();
      state.user = null;
      state.error = null;
    },
    sessionExpired: (state) => {
      clearSession();
      state.user = null;
      state.notice = 'Votre session a expiré, veuillez vous reconnecter.';
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.notice = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        // Le compte est créé mais l'API ne donne pas de jeton : personne n'est connecté.
        state.loading = false;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const selectSession = (state) => state.auth.user;
export const selectUser = (state) => state.auth.user?.data ?? null;
export const selectAuthError = (state) => state.auth.error;
export const selectAuthNotice = (state) => state.auth.notice;
export const selectAuthLoading = (state) => state.auth.loading;

export const { logout, sessionExpired, clearError } = authSlice.actions;
export default authSlice.reducer;
