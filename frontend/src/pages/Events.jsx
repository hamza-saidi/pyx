import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchEvents,
  addEvent,
  updateEvent,
  deleteEvent,
  updateRsvp,
} from '../features/events/eventsSlice';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, CircularProgress, Tooltip, MenuItem, Select
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';

const emptyEvent = { titre: '', date: '', lieu: '', description: '', index_requis: '' };

const Events = () => {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.events);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(emptyEvent);
  const [rsvpDialog, setRsvpDialog] = useState({ open: false, rsvps: [] });

  useEffect(() => { dispatch(fetchEvents()); }, [dispatch]);

  const handleOpen = (event = null) => {
    setEdit(event);
    setForm(event ? { ...event } : emptyEvent);
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (edit) {
      dispatch(updateEvent({ id: edit.id, data: form }));
    } else {
      dispatch(addEvent(form));
    }
    setOpen(false);
  };

  const handleDelete = (id) => dispatch(deleteEvent(id));

  const handleRsvpDialog = (rsvps) => setRsvpDialog({ open: true, rsvps });
  const handleRsvpClose = () => setRsvpDialog({ open: false, rsvps: [] });

  const handleRsvpChange = (rsvpId, statut) => {
    dispatch(updateRsvp({ rsvpId, statut }));
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Événements</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()}>Ajouter</Button>
      </Box>
      {loading ? <CircularProgress /> : error ? <Typography color="error">{error}</Typography> : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Titre</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Lieu</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>{e.titre}</TableCell>
                  <TableCell>{e.date ? new Date(e.date).toLocaleString() : ''}</TableCell>
                  <TableCell>{e.lieu}</TableCell>
                  <TableCell>
                    <Tooltip title="Invités / RSVP"><IconButton onClick={() => handleRsvpDialog(e.rsvps || [])}>👥</IconButton></Tooltip>
                    <Tooltip title="Modifier"><IconButton onClick={() => handleOpen(e)}><EditIcon /></IconButton></Tooltip>
                    <Tooltip title="Supprimer"><IconButton onClick={() => handleDelete(e.id)}><DeleteIcon /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{edit ? 'Modifier' : 'Ajouter'} un événement</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField label="Titre" name="titre" value={form.titre} onChange={handleChange} fullWidth margin="normal" required />
            <TextField label="Date" name="date" type="datetime-local" value={form.date || ''} onChange={handleChange} fullWidth margin="normal" required />
            <TextField label="Lieu" name="lieu" value={form.lieu} onChange={handleChange} fullWidth margin="normal" required />
            <TextField label="Description" name="description" value={form.description} onChange={handleChange} fullWidth margin="normal" multiline minRows={2} />
            <TextField label="Index requis" name="index_requis" value={form.index_requis} onChange={handleChange} fullWidth margin="normal" />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Annuler</Button>
            <Button type="submit" variant="contained">{edit ? 'Enregistrer' : 'Ajouter'}</Button>
          </DialogActions>
        </form>
      </Dialog>
      <Dialog open={rsvpDialog.open} onClose={handleRsvpClose} maxWidth="sm" fullWidth>
        <DialogTitle>Invités / RSVP</DialogTitle>
        <DialogContent>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Contact</TableCell>
                <TableCell>Statut</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rsvpDialog.rsvps.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.contact?.prenom} {r.contact?.nom} ({r.contact?.email})</TableCell>
                  <TableCell>
                    <Select
                      value={r.statut}
                      onChange={(e) => handleRsvpChange(r.id, e.target.value)}
                      size="small"
                    >
                      <MenuItem value="invité">Invité</MenuItem>
                      <MenuItem value="confirmé">Confirmé</MenuItem>
                      <MenuItem value="absent">Absent</MenuItem>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleRsvpClose}>Fermer</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Events; 