import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchTemplates,
  addTemplate,
  updateTemplate,
  deleteTemplate,
} from '../features/templates/templatesSlice';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, CircularProgress, Tooltip
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import EmailEditor from '../components/EmailEditor';

const emptyTemplate = { nom: '', contenu_html: '' };

const Templates = () => {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.templates);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(emptyTemplate);

  useEffect(() => { dispatch(fetchTemplates()); }, [dispatch]);

  const handleOpen = (template = null) => {
    setEdit(template);
    setForm(template ? { ...template } : emptyTemplate);
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleHtmlChange = (html) => setForm((f) => ({ ...f, contenu_html: html }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (edit) {
      dispatch(updateTemplate({ id: edit.id, data: form }));
    } else {
      dispatch(addTemplate(form));
    }
    setOpen(false);
  };

  const handleDelete = (id) => dispatch(deleteTemplate(id));

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Modèles d’email</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()}>Ajouter</Button>
      </Box>
      {loading ? <CircularProgress /> : error ? <Typography color="error">{error}</Typography> : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nom</TableCell>
                <TableCell>Date de création</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{t.nom}</TableCell>
                  <TableCell>{t.date_creation ? new Date(t.date_creation).toLocaleString() : ''}</TableCell>
                  <TableCell>
                    <Tooltip title="Modifier"><IconButton onClick={() => handleOpen(t)}><EditIcon /></IconButton></Tooltip>
                    <Tooltip title="Supprimer"><IconButton onClick={() => handleDelete(t.id)}><DeleteIcon /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle>{edit ? 'Modifier' : 'Ajouter'} un modèle</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField label="Nom" name="nom" value={form.nom} onChange={handleChange} fullWidth margin="normal" required />
            <Typography variant="subtitle1" mt={2} mb={1}>Contenu (éditeur drag & drop)</Typography>
            <EmailEditor value={form.contenu_html} onChange={handleHtmlChange} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Annuler</Button>
            <Button type="submit" variant="contained">{edit ? 'Enregistrer' : 'Ajouter'}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default Templates; 