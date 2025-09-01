import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { CssBaseline } from '@mui/material';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './components/MainLayout';

// Squelettes des pages modules (à compléter)
const Contacts = React.lazy(() => import('./pages/Contacts'));
const Tags = React.lazy(() => import('./pages/Tags'));
const Segments = React.lazy(() => import('./pages/Segments'));
const Campagnes = React.lazy(() => import('./pages/Campagnes'));
const Statistics = React.lazy(() => import('./pages/Statistics'));
const Events = React.lazy(() => import('./pages/Events'));
const Templates = React.lazy(() => import('./pages/Templates'));
const Users = React.lazy(() => import('./pages/Users'));

function App() {
  return (
    <Router>
      <CssBaseline />
      <React.Suspense fallback={<div>Chargement...</div>}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="contacts" element={<Contacts />} />
            <Route path="tags" element={<Tags />} />
            <Route path="segments" element={<Segments />} />
            <Route path="campagnes" element={<Campagnes />} />
            <Route path="statistics" element={<Statistics />} />
            <Route path="events" element={<Events />} />
            <Route path="templates" element={<Templates />} />
            <Route path="users" element={<Users />} />
          </Route>
        </Routes>
      </React.Suspense>
    </Router>
  );
}

export default App;
