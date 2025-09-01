import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchCampaigns,
  addCampaign,
  updateCampaign,
  deleteCampaign,
} from '../features/campaigns/campaignsSlice';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, CircularProgress, Tooltip
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import EmailEditor from '../components/EmailEditor';

const emptyCampaign = { titre: '', contenu_html: '', date_envoi: '', statut: 'en_attente' };

const Campaigns = () => {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.campaigns);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(emptyCampaign);

  useEffect(() => { dispatch(fetchCampaigns()); }, [dispatch]);

  const handleOpen = (campaign = null) => {
    setEdit(campaign);
    setForm(campaign ? { ...campaign } : emptyCampaign);
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleHtmlChange = (html) => setForm((f) => ({ ...f, contenu_html: html }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (edit) {
      dispatch(updateCampaign({ id: edit.id, data: form }));
    } else {
      dispatch(addCampaign(form));
    }
    setOpen(false);
  };

  const handleDelete = (id) => dispatch(deleteCampaign(id));

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Campagnes</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()}>Créer</Button>
      </Box>
      {loading ? <CircularProgress /> : error ? <Typography color="error">{error}</Typography> : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Titre</TableCell>
                <TableCell>Date d'envoi</TableCell>
                <TableCell>Statut</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.titre}</TableCell>
                  <TableCell>{c.date_envoi ? new Date(c.date_envoi).toLocaleString() : ''}</TableCell>
                  <TableCell>{c.statut}</TableCell>
                  <TableCell>
                    <Tooltip title="Modifier"><IconButton onClick={() => handleOpen(c)}><EditIcon /></IconButton></Tooltip>
                    <Tooltip title="Supprimer"><IconButton onClick={() => handleDelete(c.id)}><DeleteIcon /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle>{edit ? 'Modifier' : 'Créer'} une campagne</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField label="Titre" name="titre" value={form.titre} onChange={handleChange} fullWidth margin="normal" required />
            <TextField label="Date d'envoi" name="date_envoi" type="datetime-local" value={form.date_envoi || ''} onChange={handleChange} fullWidth margin="normal" />
            <Typography variant="subtitle1" mt={2} mb={1}>Contenu (éditeur drag & drop)</Typography>
            <EmailEditor value={form.contenu_html} onChange={handleHtmlChange} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Annuler</Button>
            <Button type="submit" variant="contained">{edit ? 'Enregistrer' : 'Créer'}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default Campaigns; 