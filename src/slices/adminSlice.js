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

const initialState = {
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
      // Les données d'un administrateur ne doivent pas rester pour l'utilisateur suivant.
      .addCase(logout, () => initialState)
      .addCase(sessionExpired, () => initialState);
  },
});

export const selectAdminUsers = (state) => state.admin;

export default adminSlice.reducer;
