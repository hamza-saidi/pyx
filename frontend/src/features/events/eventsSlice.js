import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from '../../api/axios';

export const fetchEvents = createAsyncThunk('events/fetchAll', async (_, thunkAPI) => {
  try {
    const res = await axios.get('/events');
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur chargement événements');
  }
});

export const addEvent = createAsyncThunk('events/add', async (data, thunkAPI) => {
  try {
    const res = await axios.post('/events', data);
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur ajout événement');
  }
});

export const updateEvent = createAsyncThunk('events/update', async ({ id, data }, thunkAPI) => {
  try {
    const res = await axios.put(`/events/${id}`, data);
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur modification événement');
  }
});

export const deleteEvent = createAsyncThunk('events/delete', async (id, thunkAPI) => {
  try {
    await axios.delete(`/events/${id}`);
    return id;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur suppression événement');
  }
});

export const inviteContact = createAsyncThunk('events/invite', async ({ eventId, contact_id }, thunkAPI) => {
  try {
    const res = await axios.post(`/events/${eventId}/invite`, { contact_id });
    return { eventId, rsvp: res.data };
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur invitation');
  }
});

export const updateRsvp = createAsyncThunk('events/updateRsvp', async ({ rsvpId, statut }, thunkAPI) => {
  try {
    const res = await axios.patch(`/events/rsvp/${rsvpId}`, { statut });
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.response?.data?.message || 'Erreur modification RSVP');
  }
});

const eventsSlice = createSlice({
  name: 'events',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchEvents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEvents.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchEvents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(addEvent.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateEvent.fulfilled, (state, action) => {
        const idx = state.items.findIndex((e) => e.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        state.items = state.items.filter((e) => e.id !== action.payload);
      })
      .addCase(inviteContact.fulfilled, (state, action) => {
        const event = state.items.find((e) => e.id === action.payload.eventId);
        if (event) {
          event.rsvps = event.rsvps ? [...event.rsvps, action.payload.rsvp] : [action.payload.rsvp];
        }
      })
      .addCase(updateRsvp.fulfilled, (state, action) => {
        state.items.forEach((event) => {
          if (event.rsvps) {
            const idx = event.rsvps.findIndex((r) => r.id === action.payload.id);
            if (idx !== -1) event.rsvps[idx] = action.payload;
          }
        });
      });
  },
});

export default eventsSlice.reducer; 