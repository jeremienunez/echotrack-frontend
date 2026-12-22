// src/slices/adminSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import userService from '../services/userService';
import { getApiErrorMessage } from '../services/apiError';
import { logout, selectSession, sessionExpired } from './authSlice';

export const USERS_PER_PAGE = 10;

export const fetchUsers = createAsyncThunk(
  'admin/fetchUsers',
  async (page, thunkAPI) => {
    const session = selectSession(thunkAPI.getState());
    try {
      const users = await userService.fetchUsers({ page, limit: USERS_PER_PAGE });
      // Réponse arrivée après une déconnexion : ces données ne sont plus à montrer.
      if (selectSession(thunkAPI.getState()) !== session) return thunkAPI.rejectWithValue(null);
      return users;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, 'La liste des utilisateurs n\'a pas pu être chargée. Veuillez réessayer.')
      );
    }
  }
);

export const fetchStats = createAsyncThunk(
  'admin/fetchStats',
  async (_, thunkAPI) => {
    const session = selectSession(thunkAPI.getState());
    try {
      const stats = await userService.fetchStats();
      if (selectSession(thunkAPI.getState()) !== session) return thunkAPI.rejectWithValue(null);
      return stats;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, 'Les chiffres de l\'entreprise n\'ont pas pu être chargés. Veuillez réessayer.')
      );
    }
  }
);

const initialState = {
  overview: { stats: null, loading: false, error: null },
  users: null, // null tant que l'API n'a pas répondu
  total: 0,
  page: 1,
  totalPages: 1,
  loading: false,
  error: null,
};

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, { payload, meta }) => {
        state.loading = false;
        state.users = payload.users;
        state.total = payload.total;
        state.totalPages = payload.totalPages;
        state.page = meta.arg;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchStats.pending, (state) => {
        state.overview.loading = true;
        state.overview.error = null;
      })
      .addCase(fetchStats.fulfilled, (state, action) => {
        state.overview = { stats: action.payload, loading: false, error: null };
      })
      .addCase(fetchStats.rejected, (state, action) => {
        state.overview.loading = false;
        state.overview.error = action.payload;
      })
      // Les données d'un administrateur ne doivent pas rester pour l'utilisateur suivant.
      .addCase(logout, () => initialState)
      .addCase(sessionExpired, () => initialState);
  },
});

export const selectAdminStats = (state) => state.admin.overview;
export const selectAdminUsers = (state) => state.admin;

export default adminSlice.reducer;
