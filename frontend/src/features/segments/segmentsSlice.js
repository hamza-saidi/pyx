import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from '../../api/axios';

export const fetchSegments = createAsyncThunk('segments/fetchAll', async (_, thunkAPI) => {
  try {
    const res = await axios.get('/segments');
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur chargement segments');
  }
});

export const addSegment = createAsyncThunk('segments/add', async (data, thunkAPI) => {
  try {
    const res = await axios.post('/segments', data);
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur ajout segment');
  }
});

export const updateSegment = createAsyncThunk('segments/update', async ({ id, data }, thunkAPI) => {
  try {
    const res = await axios.put(`/segments/${id}`, data);
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur modification segment');
  }
});

export const deleteSegment = createAsyncThunk('segments/delete', async (id, thunkAPI) => {
  try {
    await axios.delete(`/segments/${id}`);
    return id;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur suppression segment');
  }
});

const segmentsSlice = createSlice({
  name: 'segments',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSegments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSegments.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchSegments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(addSegment.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateSegment.fulfilled, (state, action) => {
        const idx = state.items.findIndex((s) => s.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteSegment.fulfilled, (state, action) => {
        state.items = state.items.filter((s) => s.id !== action.payload);
      });
  },
});

export default segmentsSlice.reducer; 