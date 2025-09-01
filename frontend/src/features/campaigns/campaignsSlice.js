import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from '../../api/axios';

export const fetchCampaigns = createAsyncThunk('campaigns/fetchAll', async (_, thunkAPI) => {
  try {
    const res = await axios.get('/campaigns');
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur chargement campagnes');
  }
});

export const addCampaign = createAsyncThunk('campaigns/add', async (data, thunkAPI) => {
  try {
    const res = await axios.post('/campaigns', data);
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur ajout campagne');
  }
});

export const updateCampaign = createAsyncThunk('campaigns/update', async ({ id, data }, thunkAPI) => {
  try {
    const res = await axios.put(`/campaigns/${id}`, data);
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur modification campagne');
  }
});

export const deleteCampaign = createAsyncThunk('campaigns/delete', async (id, thunkAPI) => {
  try {
    await axios.delete(`/campaigns/${id}`);
    return id;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur suppression campagne');
  }
});

const campaignsSlice = createSlice({
  name: 'campaigns',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCampaigns.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCampaigns.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchCampaigns.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(addCampaign.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateCampaign.fulfilled, (state, action) => {
        const idx = state.items.findIndex((c) => c.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteCampaign.fulfilled, (state, action) => {
        state.items = state.items.filter((c) => c.id !== action.payload);
      });
  },
});

export default campaignsSlice.reducer; 