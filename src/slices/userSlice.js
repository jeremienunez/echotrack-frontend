// src/slices/userSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import userService from '../services/userService';
import vehicleService from '../services/vehicleService';
import { getApiErrorMessage } from '../services/apiError';
import { logout, selectSession, sessionExpired } from './authSlice';

// Action asynchrone pour récupérer les données utilisateur
export const fetchUserData = createAsyncThunk(
  'user/fetchUserData',
  async (_, thunkAPI) => {
    const session = selectSession(thunkAPI.getState());
    try {
      const profile = await userService.fetchProfile();
      // Réponse arrivée après une déconnexion : ces données ne sont plus à montrer.
      if (selectSession(thunkAPI.getState()) !== session) return thunkAPI.rejectWithValue(null);
      return profile;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, 'Vos données n\'ont pas pu être chargées. Veuillez réessayer.')
      );
    }
  }
);

export const addJourney = createAsyncThunk(
  'user/addJourney',
  async (journey, thunkAPI) => {
    try {
      return await userService.addJourney(journey);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, 'Le trajet n\'a pas pu être enregistré. Veuillez réessayer.')
      );
    }
  }
);

export const removeJourney = createAsyncThunk(
  'user/removeJourney',
  async (id, thunkAPI) => {
    try {
      await userService.removeJourney(id);
      return id;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, 'Le trajet n\'a pas pu être supprimé. Veuillez réessayer.')
      );
    }
  }
);

export const addVehicle = createAsyncThunk(
  'user/addVehicle',
  async (vehicle, thunkAPI) => {
    try {
      return await vehicleService.add(vehicle);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, 'Le véhicule n\'a pas pu être enregistré. Veuillez réessayer.')
      );
    }
  }
);

export const removeVehicle = createAsyncThunk(
  'user/removeVehicle',
  async (id, thunkAPI) => {
    try {
      await vehicleService.remove(id);
      return id;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, 'Le véhicule n\'a pas pu être supprimé. Veuillez réessayer.')
      );
    }
  }
);

const withoutId = (list, id) => list.filter((item) => item.id !== id);

const initialState = {
  data: null,
  loading: false,
  error: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserData.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchUserData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(addJourney.fulfilled, (state, action) => {
        state.data?.journeys.push(action.payload);
      })
      .addCase(removeJourney.fulfilled, (state, action) => {
        if (state.data) state.data.journeys = withoutId(state.data.journeys, action.payload);
      })
      .addCase(addVehicle.fulfilled, (state, action) => {
        state.data?.vehicles.push(action.payload);
      })
      .addCase(removeVehicle.fulfilled, (state, action) => {
        if (state.data) state.data.vehicles = withoutId(state.data.vehicles, action.payload);
      })
      // Les données d'un utilisateur ne doivent pas rester pour le suivant.
      .addCase(logout, () => initialState)
      .addCase(sessionExpired, () => initialState);
  },
});

// Sélecteurs
export const selectUserData = (state) => state.user.data;
export const selectUserLoading = (state) => state.user.loading;
export const selectUserError = (state) => state.user.error;

export default userSlice.reducer;
