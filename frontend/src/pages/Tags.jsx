import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchTags,
  addTag,
  updateTag,
  deleteTag,
} from '../features/tags/tagsSlice';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, CircularProgress, Tooltip, Chip
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';

const emptyTag = { nom: '' };
const renderVal = (v) => {
  const s = (v === null || v === undefined) ? '' : String(v).trim();
  return s ? s : (<span style={{ color: '#9aa0a6', fontStyle: 'italic' }}>—</span>);
};

const Tags = () => {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.tags);
  const contacts = useSelector((state) => state.contacts?.items || []);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(emptyTag);
  const [search, setSearch] = useState('');

  useEffect(() => { dispatch(fetchTags()); }, [dispatch]);

  const handleOpen = (tag = null) => {
    setEdit(tag);
    setForm(tag ? { ...tag } : emptyTag);
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = (form.nom || '').trim();
    if (!trimmed) return;
    const payload = { nom: trimmed };
    if (edit) {
      dispatch(updateTag({ id: edit.id, data: payload }));
    } else {
      dispatch(addTag(payload));
    }
    setOpen(false);
  };

  const handleDelete = (id) => dispatch(deleteTag(id));

  const usageCount = useMemo(() => {
    const map = new Map();
    for (const c of contacts) {
      for (const t of (c.tags || [])) {
        map.set(t.id, (map.get(t.id) || 0) + 1);
      }
    }
    return map;
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items || [];
    return (items || []).filter(t => String(t.nom || '').toLowerCase().includes(q));
  }, [items, search]);

  const suggestions = [
    'Pays: France, Espagne, Maroc',
    'Langue: FR, EN, AR',
    'Type client: Membre, Entreprise',
    'Niveau: Débutant, Intermédiaire, Avancé',
    'Intérêts: Compétition, Formation, Offres',
  ];

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto', p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Tags</Typography>
        <Box display="flex" gap={1}>
          <TextField size="small" placeholder="Rechercher un tag" value={search} onChange={(e)=>setSearch(e.target.value)} />
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()}>Ajouter</Button>
        </Box>
      </Box>
      {loading ? <CircularProgress /> : error ? <Typography color="error">{error}</Typography> : (
        <TableContainer component={Paper} sx={{ borderRadius: 3, boxShadow: 2 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nom</TableCell>
                <TableCell>Utilisation</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{renderVal(t.nom)}</TableCell>
                  <TableCell>
                    <Chip label={`${usageCount.get(t.id) || 0} contacts`} size="small" sx={{ fontSize: 11 }} />
                  </TableCell>
                  <TableCell>
                    <Tooltip title="Modifier"><IconButton size="small" onClick={() => handleOpen(t)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Supprimer"><IconButton size="small" onClick={() => handleDelete(t.id)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
        <DialogTitle>{edit ? 'Modifier' : 'Ajouter'} un tag</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField label="Nom" name="nom" value={form.nom} onChange={handleChange} fullWidth margin="normal" required placeholder="Ex: Membre, Entreprise, FR, Compétition" />
            <Box sx={{ mt: 1 }}>
              <Typography variant="caption" color="text.secondary">Suggestions de nommage (selon vos contacts):</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                {suggestions.map((s, i) => (
                  <Chip key={i} label={s} size="small" variant="outlined" onClick={() => setForm(prev=>({ ...prev, nom: s.split(':')[1]?.split(',')[0]?.trim() || prev.nom }))} />
                ))}
              </Box>
            </Box>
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

export default Tags; 