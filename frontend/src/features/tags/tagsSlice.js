import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from '../../api/axios';

export const fetchTags = createAsyncThunk('tags/fetchAll', async (_, thunkAPI) => {
  try {
    const res = await axios.get('/tags');
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur chargement tags');
  }
});

export const addTag = createAsyncThunk('tags/add', async (data, thunkAPI) => {
  try {
    const res = await axios.post('/tags', data);
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur ajout tag');
  }
});

export const updateTag = createAsyncThunk('tags/update', async ({ id, data }, thunkAPI) => {
  try {
    const res = await axios.put(`/tags/${id}`, data);
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur modification tag');
  }
});

export const deleteTag = createAsyncThunk('tags/delete', async (id, thunkAPI) => {
  try {
    await axios.delete(`/tags/${id}`);
    return id;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur suppression tag');
  }
});

const tagsSlice = createSlice({
  name: 'tags',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTags.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTags.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchTags.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(addTag.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateTag.fulfilled, (state, action) => {
        const idx = state.items.findIndex((t) => t.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteTag.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t.id !== action.payload);
      });
  },
});

export default tagsSlice.reducer; 