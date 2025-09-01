import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import contactsReducer from '../features/contacts/contactsSlice';
import tagsReducer from '../features/tags/tagsSlice';
import segmentsReducer from '../features/segments/segmentsSlice';
import campagnesReducer from '../features/campagnes/campagnesSlice';
import statisticsReducer from '../features/statistics/statisticsSlice';
import eventsReducer from '../features/events/eventsSlice';
import templatesReducer from '../features/templates/templatesSlice';
import usersReducer from '../features/users/usersSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    contacts: contactsReducer,
    tags: tagsReducer,
    segments: segmentsReducer,
    campagnes: campagnesReducer,
    statistics: statisticsReducer,
    events: eventsReducer,
    templates: templatesReducer,
    users: usersReducer,
    // Ajouter d'autres reducers ici (contacts, tags, etc.)
  },
}); 